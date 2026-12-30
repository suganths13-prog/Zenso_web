import type { Item, Catalog } from "../catalog/read";
export type Params = Record<string, string | string[] | undefined>;
export function field(params: Params, key: string) {
  const v = params[key];
  return (typeof v === "string" ? v : "").trim().slice(0, 150);
}
export function matches(text: string, q: string) {
  const source = text.toLowerCase();
  return q
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((word) => source.includes(word));
}
export function keywords(p: Item, category: string) {
  return [
    p.name,
    category,
    p.sku,
    ...p.tags,
    p.fit,
    p.material,
    p.fabric,
    p.short_description,
    p.description,
    ...p.variants.flatMap((v) => [v.sku, v.colour, v.size]),
  ].join(" ");
}
export const available = (p: Item) =>
  p.variants.filter((v) => v.is_active && v.stock_quantity > 0);
export const price = (p: Item, adjustment = 0) =>
  (p.sale_price ?? p.base_price) + adjustment;
export function filter({ categories, products }: Catalog, params: Params) {
  const get = (k: string) => field(params, k);
  const category = get("category"),
    size = get("size"),
    colour = get("colour"),
    stock = get("stock"),
    sort = get("sort");
  const rows = products.flatMap((p) => {
    const cat = categories.find((c) => c.id === p.category_id && c.is_active);
    if (
      !p.is_active ||
      !cat ||
      (category && category !== cat.slug) ||
      !matches(keywords(p, cat.name), get("q"))
    )
      return [];
    const live = available(p);
    if ((stock === "in" && !live.length) || (stock === "out" && live.length))
      return [];
    const variants = (
      live.length ? live : p.variants.filter((v) => v.is_active)
    ).filter(
      (v) => (!size || size === v.size) && (!colour || colour === v.colour),
    );
    if (!variants.length && (size || colour)) return [];
    const values = variants.length
      ? variants.map((v) => price(p, v.price_adjustment))
      : [price(p)];
    const valid = values.filter(
      (n) =>
        n >= Number(get("min") || 0) && n <= Number(get("max") || Infinity),
    );
    return valid.length ? [{ p, value: Math.min(...valid) }] : [];
  });
  if (sort !== "rank")
    rows.sort((a, b) =>
      sort === "low"
        ? a.value - b.value
        : sort === "high"
          ? b.value - a.value
          : (sort === "new"
              ? 0
              : Number(b.p.is_featured) - Number(a.p.is_featured)) ||
            b.p.created_at.localeCompare(a.p.created_at),
    );
  return rows.map((r) => r.p);
}
