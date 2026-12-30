import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { matchesSignature } from "../lib/checkout/signatures.ts";
import {
  paymentState,
  testKey,
  pin,
  mobile,
  checkout,
} from "../lib/checkout/validation.ts";
import { options } from "../lib/orders/workflow.ts";
test("Only test key IDs are accepted", () => {
  assert.equal(testKey("rzp_test_abc"), true);
  for (const value of ["rzp_live_abc", undefined, "", "rzp_test_"])
    assert.equal(testKey(value), false);
});
test("Indian checkout contacts and PIN codes", () => {
  for (const number of ["9000000000", "+919000000000", "919000000000"])
    assert.equal(mobile.parse(number), "9000000000");
  for (const number of ["1234567890", "987", "9000000000x"])
    assert.equal(mobile.safeParse(number).success, false);
  for (const code of ["000000", "12345", "9999999", "ABCDE1"])
    assert.equal(pin.safeParse(code).success, false);
  assert.equal(pin.parse("641001"), "641001");
  assert.equal(
    checkout.safeParse({ method: "paid", amount: 0 }).success,
    false,
  );
});
test("Verify exact callback and raw webhook bytes, reject different payloads and keys", () => {
  for (const body of [Buffer.from('{"id": 1}'), "order_a|pay_a"]) {
    const sig = createHmac("sha256", "fixture").update(body).digest("hex");
    assert(matchesSignature(body, sig, "fixture"));
    for (const attempt of [null, "bad", sig.slice(1), "a".repeat(64)])
      assert(!matchesSignature(body, attempt, "fixture"));
    assert(!matchesSignature(body + " ", sig, "fixture"));
    assert(!matchesSignature(body, sig, "different"));
  }
});
test("UPI and card API response checks require capture, matched amount, currency and order", () => {
  for (const method of ["upi", "card"]) {
    const p = {
      id: "pay_a",
      method,
      amount: 100,
      order_id: "order_a",
      currency: "INR",
      captured: true,
      status: "captured",
    };
    assert.equal(paymentState(p, "order_a", 100), "captured");
    assert.equal(
      paymentState(
        { ...p, captured: false, status: "authorized" },
        "order_a",
        100,
      ),
      "pending",
    );
    assert.equal(
      paymentState({ ...p, captured: false, status: "failed" }, "order_a", 100),
      "failed",
    );
    assert.throws(() => paymentState(p, "order_a", 1));
    assert.throws(() => paymentState(p, "order_b", 100));
    assert.throws(() =>
      paymentState({ ...p, currency: "USD" }, "order_a", 100),
    );
  }
});
test("Pending online orders cannot advance through fulfilment", () => {
  assert.deepEqual(
    options(
      {
        payment_method: "razorpay",
        payment_status: "pending",
        order_status: "pending",
      },
      true,
    ),
    ["cancelled"],
  );
});
