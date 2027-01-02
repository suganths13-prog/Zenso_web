import { z } from "zod";
export const sizes = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"] as const;
export const colours = ["Black", "White", "Cherry", "Navy", "Grey", "Olive"];
export const kinds = [
  "front",
  "back",
  "side",
  "detail",
  "transparent",
] as const;
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const name = z.string().trim().min(1).max(150);
const sku = z
  .string()
  .trim()
  .toUpperCase()
  .regex(
    /^[A-Z0-9._-]{1,64}$/,
    "Use letters, numbers, dots, hyphens or underscores in SKUs.",
  );
const amount = z.number().min(0).max(99999999).multipleOf(0.01);
const base = z.object({
  id: z.uuid().optional(),
  updated_at: z.iso.datetime({ offset: true }).optional(),
  name,
  slug: z
    .string()
    .max(160)
    .regex(
      /^[a-z0-9]+(-[a-z0-9]+)*$/,
      "Use lowercase words separated by hyphens.",
    ),
  description: z.string().max(8000),
  is_active: z.boolean(),
});
const slot = z.string().max(180);
export const category = base.extend({
  display_order: z.int().nonnegative(),
  image_url: slot.nullable(),
});
export const variant = z.object({
  id: z.uuid().optional(),
  sku,
  size: z.enum(sizes),
  colour: name.max(50),
  stock_quantity: z.int().min(0).max(100000000),
  price_adjustment: z.number().min(-99999999).max(99999999).multipleOf(0.01),
  is_active: z.boolean(),
});
export const photo = z.object({ image_url: slot, image_type: z.enum(kinds) });
export const model = z.object({
  model_url: slot,
  filename: z.string().min(1).max(200),
  format: z.enum(["glb", "gltf"]),
  file_size: z.int().positive().max(26214400),
});
const detail = z.string().max(500);
export const product = base
  .extend({
    sku,
    category_id: z.uuid(),
    short_description: detail,
    base_price: amount,
    sale_price: amount.nullable(),
    tax_percent: amount.max(100).nullable(),
    material: detail,
    fit: detail,
    fabric: detail,
    care: z.string().max(3000),
    tags: z.array(z.string().trim().min(1).max(60)).max(40),
    is_featured: z.boolean(),
    new_arrival: z.boolean(),
    images: z.array(photo).max(16),
    model: model.nullable(),
    variants: z.array(variant).max(200),
  })
  .superRefine((p, c) => {
    const fail = (message: string) => c.addIssue({ code: "custom", message });
    const brands = p.tags.filter((t) => /^brand:/i.test(t));
    if (brands.length > 1 || brands.some((t) => !t.slice(6).trim()))
      fail("Enter one brand name.");
    if (p.slug === "new") fail("Choose a different slug.");
    if ((p.sale_price ?? 0) > p.base_price)
      fail("Sale price cannot exceed base price.");
    if (
      new Set([p.sku, ...p.variants.map((v) => v.sku)]).size !==
      p.variants.length + 1
    )
      fail("Use a unique SKU for the product and each variant.");
    if (
      new Set(p.variants.map((v) => v.size + "-" + v.colour.toLowerCase()))
        .size !== p.variants.length
    )
      fail("Each size and colour must be unique.");
    if (
      p.variants.some(
        (v) => v.price_adjustment + (p.sale_price ?? p.base_price) < 0,
      )
    )
      fail("A variant would have a negative price.");
  });
export const key = z.object({
  id: z.uuid(),
  updated_at: z.iso.datetime({ offset: true }),
});
export const mutation = z.discriminatedUnion("op", [
  z.object({ op: z.literal("product"), data: product }),
  z.object({ op: z.literal("category"), data: category }),
  z.object({
    op: z.literal("stock"),
    data: key.extend({
      quantity: z.int().min(0).max(100000000),
      reason: z.string().trim().min(1).max(300),
    }),
  }),
  z.object({
    op: z.literal("delete"),
    data: key.extend({ table: z.enum(["products", "categories"]) }),
  }),
  z.object({
    op: z.literal("toggle"),
    data: key.extend({
      table: z.enum(["products", "categories"]),
      active: z.boolean(),
    }),
  }),
]);
export type Product = z.infer<typeof product>;
export type Category = z.infer<typeof category>;
export type Change = z.infer<typeof mutation>;
export type Variant = z.infer<typeof variant>;
export const money = (n: number) =>
  "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const stock = (n: number) =>
  !n ? "Out of stock" : n <= 5 ? "Low stock" : "Normal stock";
export const discount = (p: Product) =>
  p.base_price && p.sale_price != null
    ? Math.round((1000 * (p.base_price - p.sale_price)) / p.base_price) / 10
    : 0;
