import "server-only";
import { cache } from "react";
import { createClient as connect } from "@supabase/supabase-js";
import { config } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { checkRole } from "@/lib/auth/check-role";
import type { Database } from "@/types/database.types";
import type { Product } from "./schema";
export function anonymous() {
  const { url, key } = config();
  return connect<Database>(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: (url, opts) => fetch(url, { ...opts, cache: "no-store" }),
    },
  });
}
export async function pages<T>(
  load: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: T[] | null; error: unknown }>,
) {
  const rows: T[] = [];
  for (let from = 0; ; from += 250) {
    const { data, error } = await load(from, from + 249);
    if (error || !data) throw Error("Catalog unavailable. Please retry.");
    rows.push(...data);
    if (data.length < 250) return rows;
  }
}
export const readCatalog = cache(async (admin = false) => {
  if (admin) await checkRole("admin");
  // Never reuse admin credentials when rendering a customer page.
  const db = admin ? await createClient() : anonymous();
  const [categories, rows] = await Promise.all([
    pages((a, b) =>
      db
        .from("categories")
        .select("*")
        .order("display_order")
        .order("id")
        .range(a, b),
    ),
    pages((a, b) =>
      db
        .from("products")
        .select(
          "*, product_images(*), product_variants(*), product_3d_assets(*)",
        )
        .order("created_at", { ascending: false })
        .order("id")
        .range(a, b),
    ),
  ]);
  const products = rows.map(
    ({ product_images, product_variants, product_3d_assets, ...p }) => {
      const m = product_3d_assets[0];
      return {
        ...p,
        material: p.material ?? "",
        fit: p.fit ?? "",
        description: p.description ?? "",
        short_description: p.short_description ?? "",
        images: product_images
          .sort((a, b) => a.display_order - b.display_order)
          .map((i) => ({
            ...i,
            image_type: i.image_type as Product["images"][number]["image_type"],
          })),
        variants: product_variants
          .map((v) => ({
            ...v,
            size: v.size as Product["variants"][number]["size"],
          }))
          .sort((a, b) => a.sku.localeCompare(b.sku)),
        model: m
          ? {
              ...m,
              format: m.format as "glb" | "gltf",
              filename: m.filename ?? "model." + m.format,
            }
          : null,
      };
    },
  );
  return {
    products,
    categories: categories.map((c) => ({
      ...c,
      description: c.description ?? "",
    })),
  };
});
export type Catalog = Awaited<ReturnType<typeof readCatalog>>;
export type Item = Catalog["products"][number];
export const readHistory = cache(async () => {
  await checkRole("admin", "inventory");
  const db = await createClient();
  return pages((a, b) =>
    db
      .from("inventory_movements")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id")
      .range(a, b),
  );
});
