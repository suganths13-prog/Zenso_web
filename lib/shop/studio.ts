import type { Catalog, Item } from "../catalog/read";
export const looks = [
  ["Streetwear", "oversized-t-shirts", "/pair.webp", "streetwear"],
  ["Casual layers", "jackets", "/515.webp", "casual"],
  ["Modern tailoring", "formal-pants", "/pair.webp", "formal"],
  ["Warm weather", "polo-t-shirts", "/0.webp", "seasonal"],
] as const;
export const tagged = (products: Item[], key: string) =>
  products.filter(
    (p) =>
      p.is_active &&
      p.tags.some((tag) => tag.trim().toLowerCase() === "look:" + key),
  );
const order = [
  "shirts",
  "t-shirts",
  "oversized-t-shirts",
  "polo-t-shirts",
  "jeans",
  "jackets",
  "cotton-pants",
  "hoodies",
];
export type Piece = {
  id: string;
  name: string;
  href: string;
  kind: string;
  image?: string | null;
  price?: number;
  colour?: string;
};
export function pieces({ products, categories }: Catalog): Piece[] {
  const cats = categories.filter((c) => c.is_active);
  const sorted = products
    .filter((p) => p.is_active && cats.some((c) => c.id === p.category_id))
    .sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
  const chosen: Item[] = [];
  for (const slug of order) {
    const cat = cats.find((c) => c.slug === slug);
    const p = sorted.find((p) => p.category_id === cat?.id);
    if (p) chosen.push(p);
  }
  if (!sorted.length)
    return order.flatMap((kind) => {
      const c = cats.find((c) => c.slug === kind);
      return c
        ? [
            {
              id: c.id,
              name: c.name,
              href: "/collections/" + kind,
              kind,
              image: c.image_url,
            },
          ]
        : [];
    });
  return [...chosen, ...sorted.filter((p) => !chosen.includes(p))]
    .slice(0, 8)
    .map((p) => ({
      id: p.id,
      name: p.name,
      href: "/products/" + p.slug,
      kind: cats.find((c) => c.id === p.category_id)!.slug,
      price: p.sale_price ?? p.base_price,
      image: (p.images.find((i) => i.image_type === "front") ?? p.images[0])
        ?.image_url,
      colour: p.variants.find((v) => v.is_active && v.stock_quantity > 0)
        ?.colour,
    }));
}
