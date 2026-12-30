import type { Item } from "@/lib/catalog/read";
import { available } from "@/lib/shop/filter";

export type Style = {
  name: string;
  colour: string;
  material: string;
  fit: string;
  description: string;
  front: string;
  back?: string;
  product?: Item;
  look?: number;
};
const campaign = [
  [
    "Hoodie",
    "Oatmeal",
    "Brushed fleece",
    "Oversized",
    "A deep hood, dropped shoulders and a roomy kangaroo pocket. A soft layer for slow mornings.",
  ],
  [
    "Overshirt",
    "Bone White",
    "Cotton twill",
    "Relaxed",
    "Two patch pockets and a clean collar bring a little structure to a light, everyday layer.",
  ],
  [
    "Camp Shirt",
    "Stone Grey",
    "Washed cotton",
    "Relaxed",
    "An open collar and loose sleeves give this sun-washed shirt an easy drape.",
  ],
  [
    "Chore Jacket",
    "Olive",
    "Cotton canvas",
    "Boxy",
    "A straight hem and generous patch pockets take a familiar workwear shape into the city.",
  ],
  [
    "Overcoat",
    "Charcoal",
    "Wool blend",
    "Longline",
    "A long, unbroken line from shoulder to hem, finished with a soft lapel.",
  ],
  [
    "Cable Knit",
    "Navy",
    "Textured knit",
    "Regular",
    "Deep cables run between a ribbed neckline and a close, softly gathered cuff.",
  ],
  [
    "Corduroy Jacket",
    "Burnt Orange",
    "Cotton corduroy",
    "Straight",
    "Fine ridges catch the afternoon light. A cropped layer with a pointed collar and twin pockets.",
  ],
  [
    "Bomber Jacket",
    "Midnight Black",
    "Matte shell",
    "Relaxed",
    "A softly rounded shoulder and ribbed trims frame a minimal zip front.",
  ],
];
export const looks: Style[] = campaign.map(
  ([name, colour, material, fit, description], i) => ({
    name,
    colour,
    material,
    fit,
    description,
    look: i,
    front: "/rail/front" + i + ".webp",
    back: "/rail/back" + i + ".webp",
  }),
);
export const digits = (n: number) => String(n).padStart(2, "0");
export function taggedLook(p: Item) {
  const tag = p.tags.find((t) => /^rail:0?[1-8]$/i.test(t.trim()));
  return tag ? Number(tag.split(":")[1]) - 1 : undefined;
}
export function railFor(products: Item[], slug: string): Style[] {
  const ordered = products
    .filter((p) => p.is_active && p.images.length)
    .sort(
      (a, b) =>
        (taggedLook(a) ?? 10) - (taggedLook(b) ?? 10) ||
        Number(b.is_featured) - Number(a.is_featured),
    );
  if (!ordered.length) {
    const start =
      (
        {
          shirts: 2,
          hoodies: 0,
          jackets: 3,
          "formal-pants": 4,
          "t-shirts": 1,
          "polo-t-shirts": 2,
          "oversized-t-shirts": 5,
          jeans: 6,
          cargos: 7,
        } as Record<string, number>
      )[slug] ?? 0;
    return [...looks.slice(start), ...looks.slice(0, start)];
  }
  return ordered
    .slice(0, 8)
    .map((p) => ({
      name: p.name,
      colour: (available(p)[0] ?? p.variants[0])?.colour ?? "",
      material: p.material,
      fit: p.fit,
      description: p.short_description || p.description,
      product: p,
      front: (
        p.images.find((i) => i.image_type === "transparent") ??
        p.images.find((i) => i.image_type === "front") ??
        p.images[0]
      ).image_url,
      back: p.images.find((i) => i.image_type === "back")?.image_url,
    }));
}
