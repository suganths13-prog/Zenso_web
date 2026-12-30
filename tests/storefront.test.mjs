import test from "node:test";
import assert from "node:assert/strict";
import { filter } from "../lib/shop/filter.ts";

// In-memory boundary cases only. No products are written to Supabase.
const a = {
  id: "a",
  category_id: "c",
  is_active: true,
  name: "A",
  sku: "A-1",
  tags: ["woven"],
  is_featured: true,
  created_at: "2025",
  base_price: 10,
  sale_price: null,
  variants: [
    {
      sku: "V-1",
      size: "M",
      colour: "Red",
      stock_quantity: 2,
      is_active: true,
      price_adjustment: 5,
    },
    {
      sku: "V-2",
      size: "L",
      colour: "Blue",
      stock_quantity: 0,
      is_active: true,
      price_adjustment: 0,
    },
  ],
};
const b = {
  ...a,
  id: "b",
  name: "B",
  is_featured: false,
  created_at: "2026",
  sale_price: 8,
  variants: [],
};
const catalog = {
  products: [
    b,
    a,
    { ...a, id: "x", is_active: false },
    { ...a, id: "y", category_id: "hidden" },
  ],
  categories: [
    { id: "c", slug: "cat", name: "Group", is_active: true },
    { id: "hidden", is_active: false },
  ],
};
const rows = (params) =>
  filter(catalog, params)
    .map((p) => p.id)
    .join("");
test("active styles only, ordered by feature, date and adjusted sale price", () => {
  assert.equal(rows({}), "ab");
  assert.equal(rows({ sort: "new" }), "ba");
  assert.equal(rows({ sort: "low" }), "ba");
  assert.equal(rows({ sort: "high" }), "ab");
  assert.equal(rows({ min: "9", max: "14" }), "");
});
test("stock, variant and category must match together", () => {
  assert.equal(rows({ stock: "in", size: "M", colour: "Blue" }), "");
  assert.equal(
    rows({ stock: "in", size: "M", colour: "Red", category: "cat" }),
    "a",
  );
  assert.equal(rows({ stock: "out" }), "b");
  assert.equal(rows({ category: "hidden" }), "");
});
test("search matches category, tags and variant SKU", () => {
  assert.equal(rows({ q: "group WoVen V-1" }), "a");
  assert.equal(rows({ q: "unknown" }), "");
});
