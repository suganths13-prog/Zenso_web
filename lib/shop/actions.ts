"use server";
import { z } from "zod";
import { anonymous } from "@/lib/catalog/read";
import { checkRole } from "@/lib/auth/check-role";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
export async function subscribe(_: string, form: FormData) {
  const email = z
    .email()
    .max(254)
    .safeParse(String(form.get("email")).trim().toLowerCase());
  if (!email.success) return "Enter a valid email address.";
  try {
    const { error } = await anonymous().rpc("subscribe_newsletter", {
      address: email.data,
    });
    if (!error) return "You’re on the list. Thank you for subscribing.";
  } catch {}
  return "Couldn’t subscribe right now. Please try again.";
}
export async function changeBag(variant: string, delta: number) {
  const user = await checkRole("customer", "cart");
  if (!z.uuid().safeParse(variant).success || ![1, -1, 0].includes(delta))
    return "Invalid selection.";
  const stale = "Bag changed. Refresh and try again.";
  try {
    const db = await createClient(true);
    const cart = await db
      .from("carts")
      .upsert({ user_id: user.id }, { onConflict: "user_id" })
      .select("id")
      .single();
    if (!cart.data) return "Couldn’t open your bag.";
    const cart_id = cart.data.id;
    const { data: row, error } = await db
      .from("cart_items")
      .select("quantity,id")
      .eq("cart_id", cart_id)
      .eq("variant_id", variant)
      .maybeSingle();
    if (error) return stale;
    const quantity = delta ? (row?.quantity ?? 0) + delta : 0;
    if (quantity <= 0) {
      if (!row) return stale;
      const removed = await db
        .from("cart_items")
        .delete()
        .eq("id", row.id)
        .eq("quantity", row.quantity)
        .select("id")
        .single();
      if (removed.error) return stale;
    } else {
      const { data: v } = await db
        .from("product_variants")
        .select("stock_quantity,product_id")
        .eq("id", variant)
        .single();
      if (!v || quantity > Math.min(999, v.stock_quantity))
        return "No more stock available for this option.";
      const saved = row
        ? await db
            .from("cart_items")
            .update({ quantity })
            .eq("id", row.id)
            .eq("quantity", row.quantity)
            .select("id")
            .single()
        : await db
            .from("cart_items")
            .insert({
              quantity,
              cart_id,
              variant_id: variant,
              product_id: v.product_id,
            });
      if (saved.error) return stale;
    }
  } catch {
    return "Couldn’t update your bag. Refresh and try again.";
  }
  revalidatePath("/", "layout");
  return "";
}
