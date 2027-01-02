"use server";
import { z } from "zod";
import { anonymous } from "@/lib/catalog/read";
import { checkRole } from "@/lib/auth/check-role";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
export async function subscribe(_: string, form: FormData) {
  if (process.env.ZENSO_DEMO_PORT)
    return "Subscriptions are disabled in demo mode.";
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
import { getUser } from "@/lib/auth/get-user";
import { guest, saveGuest, mergeGuest } from "./guest";
import { line, resolveLine } from "./basket";
import { readCatalog } from "@/lib/catalog/read";
export async function changeBag(
  variant: string,
  delta: number,
  move = false,
  member = false,
) {
  const operation =
    delta === 0 ? "remove" : delta === -1 ? "decrease" : move ? "move" : "add";
  const parsed = line.safeParse({ variant, quantity: delta <= 0 ? 1 : delta });
  if (
    !parsed.success ||
    typeof delta !== "number" ||
    typeof member !== "boolean" ||
    (delta < 0 && delta !== -1) ||
    typeof move !== "boolean"
  )
    return "Invalid selection.";
  const { profile, error } = await getUser();
  if (profile && profile.role !== "customer")
    return "Use a customer account to shop.";
  if (!profile && (member || error !== "session"))
    return "Please sign in again to continue.";
  const unavailable = "This quantity isn’t available. Refresh to check stock.";
  try {
    if (profile) {
      const db = await createClient(true);
      const result = await db.rpc("edit_customer_bag", {
        lines: [parsed.data],
        operation,
      });
      if (result.error)
        return result.error.code === "23514"
          ? unavailable
          : "Couldn’t update your bag. Refresh and retry.";
    } else {
      const items = await guest();
      const old = items.find((i) => i.variant === variant)?.quantity ?? 0;
      const next = items.filter((i) => i.variant !== variant);
      if (delta && old + delta > 0) {
        const item = { variant, quantity: old + delta };
        const match = resolveLine((await readCatalog()).products, item);
        if (!match) return unavailable;
        if (delta < 0 && match.limit > 0)
          item.quantity = Math.min(match.limit, item.quantity);
        else if (!match.valid) return unavailable;
        if (next.length >= 40) return "Sign in to save more than 40 styles.";
        next.push(item);
      }
      await saveGuest(next);
    }
  } catch {
    return "Couldn’t update your bag. Refresh and retry.";
  }
  revalidatePath("/", "layout");
  return "";
}
export async function retryMerge() {
  await checkRole("customer", "cart");
  await mergeGuest(await createClient(true));
  revalidatePath("/", "layout");
}
export async function saveWish(id: string, add: boolean) {
  const user = await checkRole("customer", "wishlist");
  if (!z.uuid().safeParse(id).success || typeof add !== "boolean")
    return "Invalid style.";
  try {
    const db = await createClient(true);
    const { error } = add
      ? await db.from("wishlist_items").insert({ product_id: id })
      : await db
          .from("wishlist_items")
          .delete()
          .eq("product_id", id)
          .eq("user_id", user.id);
    if (error && error.code !== "23505")
      return "This style could not be saved. Refresh and retry.";
  } catch {
    return "Wishlist unavailable. Please try again.";
  }
  revalidatePath("/", "layout");
  return "";
}
