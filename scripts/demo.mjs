// Read-only PostgREST fixtures. No credentials, migrations or live records.
import { createServer } from "node:http";
import { once } from "node:events";
const id = (n) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const categories = ["Shirts", "Jackets", "Hoodies", "Sweatshirts"].map(
  (name, i) => ({
    id: id(i + 1),
    name,
    slug: name.toLowerCase(),
    description: "Sample collection for browsing and guest bag testing.",
    is_active: true,
    display_order: i,
    image_url: null,
  }),
);
const products = [
  ["Oatmeal Hoodie", 2, "Oatmeal", "Brushed fleece", "Oversized", 1699, 1299],
  ["Bone Overshirt", 0, "Ivory", "Cotton", "Relaxed", 1499, null],
  ["Stone Camp Shirt", 0, "Grey", "Linen", "Regular", 1299, 999],
  ["Olive Chore Jacket", 1, "Olive", "Cotton", "Boxy", 2399, null],
  ["Charcoal Overcoat", 1, "Charcoal", "Wool blend", "Longline", 3499, 2799],
  ["Navy Cable Knit", 3, "Navy", "Cotton", "Regular", 1899, null],
  ["Rust Corduroy Jacket", 1, "Rust", "Corduroy", "Regular", 2699, 2199],
  ["Midnight Bomber", 1, "Black", "Nylon", "Relaxed", 2499, null],
].map(([name, cat, colour, material, fit, base_price, sale_price], i) => {
  const sku = "DEMO-0" + (i + 1),
    product_id = id(20 + i);
  return {
    id: product_id,
    name,
    category_id: categories[cat].id,
    slug: name.toLowerCase().replaceAll(" ", "-"),
    sku,
    material,
    fit,
    base_price,
    sale_price,
    is_active: true,
    is_featured: i < 4,
    new_arrival: i < 4,
    created_at: new Date(Date.now() - i * 8 * 86400000).toISOString(),
    tags: [
      "brand:" + (i % 2 ? "Studio 08" : "ZENSO"),
      "rail:" + (i + 1),
      "look:" +
        [
          "streetwear",
          "casual",
          "seasonal",
          "casual",
          "formal",
          "formal",
          "casual",
          "streetwear",
        ][i],
    ],
    short_description: colour + " · " + material + " · " + fit + " fit",
    description:
      "Demo style for testing size selection, photography and pricing.",
    care: "Follow the garment label.",
    product_images: ["front", "back"].map((image_type, j) => ({
      id: id(100 + 2 * i + j),
      product_id,
      image_type,
      image_url: "/rail/" + image_type + i + ".webp",
      display_order: j,
    })),
    product_variants: ["XS", "S", "M", "L", "XL", "XXL"].map((size, j) => ({
      id: id(200 + i * 6 + j),
      product_id,
      size,
      colour,
      sku: sku + "-" + size,
      stock_quantity: j === 5 ? 0 : 3 + j,
      price_adjustment: 0,
      is_active: true,
    })),
    product_3d_assets: [],
  };
});
const ranks = (indices) =>
  indices.map((i, j) => ({ style_id: products[i].id, position_no: j + 1 }));
export async function startDemo() {
  const routes = new Map([
    ["GET /rest/v1/categories", categories],
    ["GET /rest/v1/products", products],
    ["POST /rest/v1/rpc/top_styles", ranks([2, 4, 5, 3])],
    ["POST /rest/v1/rpc/trending_styles", ranks([6, 1, 7, 0])],
  ]);
  const db = createServer((req, res) => {
    const data = routes.get(req.method + " " + req.url.split("?")[0]);
    req.resume();
    res.writeHead(data ? 200 : 403, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data ?? { message: "Read-only demonstration" }));
  });
  db.listen(0, "127.0.0.1");
  await once(db, "listening");
  process.env.ZENSO_DEMO_PORT = String(db.address().port);
  for (const name of [
    "RAZORPAY_KEY_ID",
    "RAZORPAY_KEY_SECRET",
    "RAZORPAY_WEBHOOK_SECRET",
    "SUPABASE_SERVICE_ROLE_KEY",
  ])
    process.env[name] = "";
  return db;
}
