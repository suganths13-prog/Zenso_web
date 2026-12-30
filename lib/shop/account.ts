"use server";
import { z } from "zod";
import { checkRole } from "@/lib/auth/check-role";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
const phone = z
  .string()
  .trim()
  .regex(/^(?:[+]?91)?[6-9]\d{9}$/);
const required = z.string().trim().min(1).max(120);
const optional = z.string().trim().max(160);
const address = z.object({
  full_name: required,
  phone,
  house_number: required,
  street: required,
  area: optional,
  landmark: optional,
  city: required,
  district: optional,
  state: required,
  pincode: z
    .string()
    .trim()
    .regex(/^[1-9]\d{5}$/),
});
const failure = "Unable to save this change. Refresh and try again.";
export async function updateProfile(_: string, form: FormData) {
  const user = await checkRole("customer", "account", "/account/profile");
  const data = z
    .object({ full_name: required, contact_phone: phone.or(z.literal("")) })
    .safeParse(Object.fromEntries(form));
  if (!data.success)
    return "Enter your name and a valid Indian mobile number, or leave phone blank.";
  try {
    const { error } = await (
      await createClient(true)
    )
      .from("profiles")
      .update({ ...data.data, contact_phone: data.data.contact_phone || null })
      .eq("id", user.id)
      .select("id")
      .single();
    if (error) return failure;
    revalidatePath("/account", "layout");
    revalidatePath("/checkout");
    return "Profile saved.";
  } catch {
    return failure;
  }
}
export async function changeAddress(_: string, form: FormData) {
  const user = await checkRole("customer", "account", "/account/addresses");
  const key = z
    .discriminatedUnion("op", [
      z.object({ op: z.literal("add") }),
      z.object({ op: z.enum(["update", "delete", "default"]), id: z.uuid() }),
    ])
    .safeParse(Object.fromEntries(form));
  if (!key.success) return failure;
  try {
    const db = await createClient(true);
    const input = key.data;
    if (input.op === "default") {
      const { error } = await db.rpc("default_address", { target: input.id });
      if (error) return failure;
    } else if (input.op === "delete") {
      const { error } = await db
        .from("addresses")
        .delete()
        .eq("user_id", user.id)
        .eq("id", input.id)
        .select("id")
        .single();
      if (error) return failure;
    } else {
      const result = address.safeParse(Object.fromEntries(form));
      if (!result.success)
        return "Check the required fields, phone number and six-digit PIN code.";
      const query =
        input.op === "add"
          ? db.from("addresses").insert({ ...result.data, user_id: user.id })
          : db
              .from("addresses")
              .update(result.data)
              .eq("user_id", user.id)
              .eq("id", input.id);
      const { error } = await query.select("id").single();
      if (error) return failure;
    }
    revalidatePath("/account", "layout");
    revalidatePath("/checkout");
    return input.op === "delete"
      ? "Address removed."
      : input.op === "default"
        ? "Default address saved."
        : "Address saved.";
  } catch {
    return failure;
  }
}
