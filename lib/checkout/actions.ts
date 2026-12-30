"use server";
import { z } from "zod";
import { revalidatePath, updateTag } from "next/cache";
import { checkRole } from "@/lib/auth/check-role";
import { createClient } from "@/lib/supabase/server";
import { checkout, settings, paymentId } from "./validation";
import {
  backend,
  enabled,
  startGateway,
  fetchPayment,
  change,
  reconcile,
  requestRefund,
} from "./gateway";
import { matchesSignature } from "./signatures";
type Outcome =
  | { error: string }
  | { id: string; success: boolean }
  | { id: string; gateway: string; key: string; amount: number };
const stale =
  "Check your details and reload to review the latest availability and prices.";
export async function place(input: unknown): Promise<Outcome> {
  const user = await checkRole("customer", "checkout", "/checkout");
  const parsed = checkout.safeParse(input);
  if (!parsed.success)
    return {
      error: "Select a valid address, Indian mobile number and payment method.",
    };
  const { token, phone, method, destination, instructions, quote } =
    parsed.data;
  const online = method === "razorpay";
  if (online && !enabled()) return { error: "Online payment is unavailable." };
  let id: string | undefined;
  try {
    const db = await createClient();
    const result = await (online ? backend() : db).rpc("place_order", {
      buyer: user.id,
      token,
      destination,
      phone_number: phone,
      instructions,
      method,
      quote,
    });
    if (result.error || !result.data) return { error: stale };
    id = result.data;
    updateTag("storefront");
    const { data: o } = await db
      .from("orders")
      .select("payment_status,payment_method,order_status,total_amount")
      .eq("id", id)
      .eq("customer_id", user.id)
      .single();
    if (!o || o.order_status === "cancelled" || !o.total_amount)
      return { id, success: false };
    if (o.payment_method === "cod" || o.payment_status === "paid") {
      revalidatePath("/", "layout");
      return { id, success: true };
    }
    if (!online || o.payment_status !== "pending")
      return { id, success: false };
    const amount = Math.round(o.total_amount * 100);
    const gateway = await startGateway(id, amount);
    if (!gateway) return { id, success: false };
    return { id, gateway, key: process.env.RAZORPAY_KEY_ID!, amount };
  } catch {
    return id
      ? { id, success: false }
      : {
          error:
            "Couldn’t confirm your order. Check My orders before retrying.",
        };
  }
}
export async function finish(id: string, response: unknown) {
  const user = await checkRole("customer", "orders", "/account/orders");
  if (!enabled() || !z.uuid().safeParse(id).success) return false;
  try {
    const { data: o } = await (
      await createClient()
    )
      .from("orders")
      .select("razorpay_order_id,payment_status,order_status")
      .eq("id", id)
      .eq("customer_id", user.id)
      .eq("payment_method", "razorpay")
      .single();
    if (!o?.razorpay_order_id || o.order_status === "cancelled") return false;
    if (o.payment_status === "paid") return true;
    const parsed = z
      .object({
        razorpay_order_id: z.literal(o.razorpay_order_id),
        razorpay_payment_id: paymentId,
        razorpay_signature: z.string().length(64),
      })
      .safeParse(response);
    if (!parsed.success) return false;
    const { razorpay_payment_id: pid, razorpay_signature: sig } = parsed.data;
    if (
      !matchesSignature(
        o.razorpay_order_id + "|" + pid,
        sig,
        process.env.RAZORPAY_KEY_SECRET!,
      )
    )
      return false;
    const state = await reconcile(
      await fetchPayment(pid),
      "callback:" + pid,
      id,
    );
    revalidatePath("/", "layout");
    return state === "captured";
  } catch {
    return false;
  }
}
export async function dismiss(id: string) {
  const user = await checkRole("customer", "orders", "/account/orders");
  if (!enabled() || !z.uuid().safeParse(id).success) return;
  const { data } = await (
    await createClient()
  )
    .from("orders")
    .select("id")
    .eq("id", id)
    .eq("customer_id", user.id)
    .eq("payment_method", "razorpay")
    .eq("payment_status", "pending")
    .maybeSingle();
  if (data) {
    await change(id, "abort", "dismiss:" + id);
    revalidatePath("/", "layout");
  }
}
export async function managePayment(_: string, form: FormData) {
  const user = await checkRole("admin", "orders");
  const db = await createClient(true);
  const op = form.get("operation");
  try {
    if (op === "configure") {
      const raw = z
        .string()
        .regex(/^\d+(\.\d{1,2})?$/)
        .safeParse(form.get("delivery"));
      if (!raw.success)
        return "Enter a delivery charge with up to two decimals.";
      const data = settings.safeParse({
        cod: form.has("cod"),
        delivery: Number(raw.data),
      });
      if (!data.success) return "Check the delivery charge.";
      const { error } = await db.rpc("configure_checkout", data.data);
      if (error) throw Error();
    } else {
      const id = z.uuid().parse(form.get("id"));
      if (op === "collect") {
        const { error } = await db.rpc("collect_cod", { target: id });
        if (error) throw Error();
      } else if (op === "refund") await requestRefund(id, user.id);
      else return "Invalid operation.";
    }
    revalidatePath("/", "layout");
    return op === "refund"
      ? "Refund request checked. See the gateway status."
      : "Saved.";
  } catch {
    return "Update not confirmed. Check the order and gateway before retrying.";
  }
}
