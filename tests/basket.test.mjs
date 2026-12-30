import test from "node:test";
import assert from "node:assert/strict";
import {
  encodeGuest,
  parseGuest,
  resolveLine,
  returnPath,
} from "../lib/shop/basket.ts";
const variant = "33d68a45-75c7-4de0-90c0-258589706c5b";
const line = { variant, quantity: 2 };
test("guest bag accepts only unique variant IDs and whole quantities", () => {
  assert.deepEqual(parseGuest(encodeGuest([line])), [line]);
  for (const value of [
    "invalid:1",
    variant + ":0",
    variant + ":1000",
    variant + ":1.2",
    variant + ":1," + variant + ":2",
    variant + ":Infinity",
  ])
    assert.deepEqual(parseGuest(value), []);
});
test("server pricing uses current variant, discounts and stock", () => {
  const p = {
    is_active: true,
    base_price: 1.15,
    sale_price: 1.05,
    variants: [
      {
        id: variant,
        is_active: true,
        price_adjustment: 0.1,
        stock_quantity: 2,
      },
    ],
  };
  const result = resolveLine([p], { ...line, price: 0 });
  assert.equal(result.full, 250);
  assert.equal(result.net, 230);
  assert.equal(result.valid, true);
  assert.equal(resolveLine([p], { ...line, quantity: 3 }).valid, false);
  p.variants[0].is_active = false;
  assert.equal(resolveLine([p], line), null);
});
test("login returns only to known customer pages", () => {
  for (const v of [
    "//example.com",
    "https://example.com",
    "/admin/dashboard",
    "/staff",
    "/account/../admin",
    "/cart?next=x",
  ])
    assert.equal(returnPath(v), "/account");
  for (const v of [
    "/cart",
    "/orders",
    "/account/addresses",
    "/account/profile",
    "/account/orders",
    "/account/wishlist",
  ])
    assert.equal(returnPath(v), v);
});
