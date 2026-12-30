import test from "node:test";
import assert from "node:assert/strict";
import { pieces, tagged } from "../lib/shop/studio.ts";

test("empty catalogue uses only active collection links, without prices", () => {
  const categories = [
    { id: "1", name: "Shirts", slug: "shirts", is_active: true },
    { id: "2", name: "Jeans", slug: "jeans", is_active: false },
  ];
  assert.deepEqual(
    pieces({ categories, products: [] }).map((p) => [p.href, p.price]),
    [["/collections/shirts", undefined]],
  );
  assert.deepEqual(pieces({ categories: [], products: [] }), []);
});
test("rack maps unique slugs, prioritises category variety, front photo and sale price", () => {
  const categories = ["shirts", "jeans"].map((slug) => ({
    id: slug,
    slug,
    is_active: true,
  }));
  const products = Array.from({ length: 11 }, (_, i) => ({
    id: String(i),
    slug: String(i),
    category_id: i === 10 ? "jeans" : "shirts",
    is_active: i > 0,
    variants: [],
    images: [
      { image_url: "back" },
      { image_url: "front", image_type: "front" },
    ],
    tags: i % 2 ? [] : ["Look:formal"],
    sale_price: 0,
    base_price: 1,
  }));
  const result = pieces({ products, categories });
  assert.equal(result.length, 8);
  assert.equal(new Set(result.map((p) => p.href)).size, 8);
  assert.equal(result[1].href, "/products/10");
  assert.equal(result[0].price, 0);
  assert.equal(result[0].image, "front");
  assert.equal(tagged(products, "formal").length, 5);
});
