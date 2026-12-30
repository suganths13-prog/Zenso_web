import test from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import {
  canCustomerCancel,
  queryOrders,
  options,
  states,
} from "../lib/orders/workflow.ts";

test("staff forward workflow, final states and cancellation scope", () => {
  for (let i = 0; i < states.length; i++) {
    const input = {
      order_status: states[i],
      payment_method: "COD",
      payment_status: "pending",
    };
    const next = i < 5 ? [states[i + 1]] : [];
    for (const admin of [true, false]) {
      assert.deepEqual(
        options(input, admin),
        i < (admin ? 4 : 2) ? [...next, "cancelled"] : next,
      );
    }
  }
});
test("prepaid dispatch requires verified payment", () => {
  const input = {
    order_status: "packed",
    payment_method: "online",
    payment_status: "pending",
  };
  assert.deepEqual(options(input, false), []);
  assert.deepEqual(options({ ...input, payment_status: "paid" }, false), [
    "shipped",
  ]);
  assert.deepEqual(options({ ...input, payment_status: "refunded" }, true), [
    "cancelled",
  ]);
});
test("PostgREST request includes search, status, customer, Indian date range and pagination", async () => {
  let params;
  // Capture only the generated request. No account, session or remote data.
  const db = createClient("https://example.invalid", "unused", {
    global: {
      fetch: async (url) => {
        params = new URL(url).searchParams;
        return new Response("[]", {
          headers: {
            "Content-Range": "*/0",
            "Content-Type": "application/json",
          },
        });
      },
    },
  });
  const customer = "fdd48acc-e064-4128-b8a1-d3c6aae72500";
  await queryOrders(db, {
    q: "ZN-123",
    status: "confirmed",
    date: "2026-12-30",
    sort: "oldest",
    page: "2",
    customer,
  });
  assert.equal(
    params.get("or"),
    "(order_number.ilike.*ZN-123*,customer_name.ilike.*ZN-123*,customer_phone.ilike.*ZN-123*)",
  );
  assert.equal(params.get("order_status"), "eq.confirmed");
  assert.deepEqual(params.getAll("created_at"), [
    "gte.2026-12-29T18:30:00.000Z",
    "lt.2026-12-30T18:30:00.000Z",
  ]);
  assert.equal(params.get("customer_id"), "eq." + customer);
  assert.equal(params.get("order"), "created_at.asc,id.asc");
  assert.equal(params.get("offset"), "12");
  assert.equal(params.get("limit"), "12");
  await queryOrders(db, {
    q: "x),status.eq.cancelled",
    status: "invalid",
    date: "bad",
    page: "-1",
  });
  assert.equal(params.get("order_status"), null);
  assert.equal(params.get("order"), "created_at.desc,id.asc");
  assert.equal(params.get("offset"), "0");
  assert.equal(params.get("or").includes("),"), false);
});

test("customers may cancel only before processing and after any required refund", () => {
  for (const order_status of states)
    for (const payment_status of ["pending", "failed", "refunded", "paid"])
      assert.equal(
        canCustomerCancel({ order_status, payment_status }),
        ["pending", "confirmed"].includes(order_status) &&
          payment_status !== "paid",
      );
});
