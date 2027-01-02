import "server-only";
import { cache } from "react";
import { anonymous, readCatalog, pages } from "@/lib/catalog/read";
import { getUser } from "@/lib/auth/get-user";
import { createClient } from "@/lib/supabase/server";
import { available, recent } from "./filter";

import { unstable_cache } from "next/cache";
import { config } from "@/lib/supabase/config";

// Only anonymous RLS-filtered data goes into the shared cache. Never cache
// failures, cookies, admin queries, account data or checkout validation.
const publicCatalog = unstable_cache(
  async (_project: string) => ({
    catalog: await readCatalog(),
    fetched: Date.now(),
  }),
  ["public-catalog-v1"],
  { revalidate: 30, tags: ["storefront"] },
);
const popular = unstable_cache(
  async (_project: string) => {
    const { data, error } = await anonymous().rpc("top_styles");
    if (error) throw Error("Ranking unavailable");
    return data ?? [];
  },
  ["public-ranking-v1"],
  { revalidate: 120, tags: ["storefront"] },
);
export const storefront = cache(async (fresh = false) => {
  try {
    if (fresh) return { ...(await readCatalog()), offline: false };
    const snapshot = await publicCatalog(config().url);
    // Bound stale reads even when background refreshes keep failing.
    const catalog =
      Date.now() - snapshot.fetched > 60000
        ? await readCatalog()
        : snapshot.catalog;
    return { ...catalog, offline: false };
  } catch {
    return { products: [], categories: [], offline: true };
  }
});
const trending = unstable_cache(
  async (_project: string) => {
    const { data, error } = await anonymous().rpc("trending_styles");
    if (error) throw Error("Trending unavailable");
    return data ?? [];
  },
  ["mens-trending-v1"],
  { revalidate: 120, tags: ["storefront"] },
);
export const selections = cache(async () => {
  const { products } = await storefront();
  const live = products.filter((p) => p.is_active && available(p).length);
  const now = Date.now();
  const arrivals = live.filter((p) => recent(p, now));
  const byId = new Map(live.map((p) => [p.id, p]));
  async function ranking(fetcher: typeof popular) {
    if (!live.length) return [];
    try {
      return (await fetcher(config().url)).flatMap(
        (r) => byId.get(r.style_id) ?? [],
      );
    } catch {
      return null;
    }
  }
  const [best, trend] = await Promise.all([
    ranking(popular),
    ranking(trending),
  ]);
  return { arrivals, best, trend };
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
