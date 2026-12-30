import "server-only";
import { cache } from "react";
import { anonymous, readCatalog, pages } from "@/lib/catalog/read";
import { getUser } from "@/lib/auth/get-user";
import { createClient } from "@/lib/supabase/server";
import { available } from "./filter";

export const storefront = cache(async () => {
  try {
    return { ...(await readCatalog()), offline: false };
  } catch {
    return { products: [], categories: [], offline: true };
  }
});
export const selections = cache(async () => {
  const { products } = await storefront();
  const live = products.filter((p) => available(p).length);
  const arrivals = live.filter((p) => p.new_arrival);
  const { data } = live.length
    ? await anonymous().rpc("top_styles")
    : { data: [] };
  const ranked = (data ?? []).flatMap((r) =>
    live.filter((p) => p.id === r.style_id),
  );
  const featured = live.filter((p) => p.is_featured);
  return {
    arrivals,
    best: ranked.length ? ranked : featured.length ? featured : live,
    label: ranked.length
      ? "Best Sellers"
      : featured.length
        ? "Featured styles"
        : "The collection",
  };
});

import { guest } from "./guest";
export const bag = cache(async () => {
  const user = (await getUser()).profile;
  if (user?.role !== "customer")
    return {
      items: await guest(),
      customer: false,
      wishes: [] as string[],
      pending: false,
    };
  const db = await createClient();
  const [lines, wishes, pending] = await Promise.all([
    pages((a, b) =>
      db
        .from("cart_items")
        .select("variant_id,quantity")
        .order("id")
        .range(a, b),
    ),
    pages((a, b) =>
      db
        .from("wishlist_items")
        .select("product_id")
        .order("product_id")
        .range(a, b),
    ),
    guest(),
  ]);
  return {
    items: lines.map((i) => ({ variant: i.variant_id, quantity: i.quantity })),
    customer: true,
    wishes: wishes.map((i) => i.product_id),
    pending: !!pending.length,
  };
});
