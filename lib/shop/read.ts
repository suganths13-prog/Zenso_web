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
export const bag = cache(async () => {
  const user = (await getUser()).profile;
  if (user?.role !== "customer") return { items: [], customer: false };
  const db = await createClient();
  const items = await pages((a, b) =>
    db
      .from("cart_items")
      .select("id,product_id,variant_id,quantity")
      .order("id")
      .range(a, b),
  );
  return { items, customer: true };
});
