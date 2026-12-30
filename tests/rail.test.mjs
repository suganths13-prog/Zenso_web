import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import ts from "typescript";
import { available } from "../lib/shop/filter.ts";
const source = readFileSync("components/customer/rail/collection.ts", "utf8");
const api = {};
new Function(
  "require",
  "exports",
  ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText,
)(() => ({ available }), api);
test("Campaign uses eight front/back image pairs without inventory or prices", () => {
  const preview = api.railFor([], "shirts");
  assert.equal(preview.length, 8);
  assert.equal(preview[0].name, "Camp Shirt");
  assert.equal(new Set(preview.map((s) => s.look)).size, 8);
  for (const s of preview) {
    assert.ok(!s.product && !s.price);
    for (const file of [s.front, s.back, "/rail/model" + s.look + ".webp"])
      assert.ok(existsSync("public" + file));
  }
});
test("An active product replaces the preview, prefers the transparent image and respects rail order", () => {
  const base = {
    is_active: true,
    images: [
      { image_type: "front", image_url: "front" },
      { image_type: "transparent", image_url: "cutout" },
    ],
    variants: [],
    tags: [],
    name: "A",
  };
  const rows = api.railFor(
    [
      base,
      { ...base, name: "B", tags: ["rail:03"] },
      { ...base, is_active: false, name: "hidden" },
    ],
    "shirts",
  );
  assert.deepEqual(
    rows.map((r) => r.name),
    ["B", "A"],
  );
  assert.equal(rows[0].front, "cutout");
  assert.equal(rows[0].back, undefined);
  assert.equal(rows[0].product.name, "B");
});
