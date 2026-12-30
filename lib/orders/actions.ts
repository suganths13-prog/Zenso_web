"use server";
import { z } from "zod";
import { revalidatePath, updateTag } from "next/cache";
import { checkRole } from "@/lib/auth/check-role";
import { createClient } from "@/lib/supabase/server";
import { states, options } from "./workflow";
const operation = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("status"), next: z.enum(states) }),
  z.object({ kind: z.literal("assign"), next: z.uuid().nullable() }),
]);
const schema = z.object({
  area: z.enum(["staff", "admin"]),
  id: z.uuid(),
  version: z.iso.datetime({ offset: true }),
  operation,
});
export async function changeOrder(input: z.infer<typeof schema>) {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return "Invalid request.";
  const { area, id, version, operation: op } = parsed.data;
  const user = await checkRole(area, "orders");
  const admin = user.role === "admin" || user.role === "super_admin";
  if (!admin && op.kind === "assign") return "Administrator required.";
  const stale = "This order changed or is unavailable. Reload the page.";
  try {
    const db = await createClient(true);
    const { data, error } = await db
      .from("orders")
      .select("order_status,payment_method,payment_status,assigned_to")
      .eq("id", id)
      .eq("updated_at", version)
      .maybeSingle();
    if (error || !data || (!admin && data.assigned_to !== user.id))
      return stale;
    if (op.kind === "status" && !options(data, admin).includes(op.next))
      return "Status change not allowed.";
    const update =
      op.kind === "assign"
        ? { assigned_to: op.next }
        : { order_status: op.next };
    const result = await db
      .from("orders")
      .update(update)
      .eq("id", id)
      .eq("updated_at", version)
      .select("id")
      .maybeSingle();
    if (result.error)
      return "Unable to update. Check the staff assignment and order status.";
    if (!result.data) return stale;
    updateTag("storefront");
    for (const root of ["/staff", "/admin"]) revalidatePath(root, "layout");
    revalidatePath("/orders");
    return "Saved";
  } catch {
    return "Connection interrupted. Refresh before retrying.";
  }
}

const cancellation = schema.pick({ id: true, version: true }).extend({
  reason: z.string().trim().min(1).max(500),
});
export async function cancelOrder(input: z.infer<typeof cancellation>) {
  await checkRole("customer", "orders");
  const parsed = cancellation.safeParse(input);
  if (!parsed.success) return "Enter a reason between 1 and 500 characters.";
  const { id, version, reason } = parsed.data;
  try {
    const { data, error } = await (
      await createClient(true)
    ).rpc("cancel_own_order", { target: id, expected: version, reason });
    if (error)
      return "We couldn't confirm the cancellation. Refresh your orders before trying again.";
    if (!data)
      return "This order has changed or is no longer eligible. Refresh your orders.";
  } catch {
    return "Connection interrupted. Refresh your orders to check the status.";
  }
  updateTag("storefront");
  revalidatePath("/orders");
  for (const root of ["/staff", "/admin"]) revalidatePath(root, "layout");
  return null;
}
