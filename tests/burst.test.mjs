import { test } from "node:test";
import assert from "node:assert/strict";
import { eligible } from "../scripts/burst.mjs";
const req = (url, headers = {}, method = "GET") =>
  eligible({ url, method, headers: { accept: "text/html", ...headers } });
test("only a small set of public HTML pages can share work", () => {
  for (const url of [
    "/",
    "/products",
    "/collections/shirts",
    "/products/a-1",
    "/brands",
    "/products?edit=sale",
  ])
    assert.ok(req(url));
  for (const url of [
    "/admin",
    "/staff",
    "/login",
    "/account",
    "/wishlist",
    "/orders",
    "/cart",
    "/checkout",
    "/api/search",
    "/products?q=name",
    "//example.org",
    "/products/../account",
  ])
    assert.ok(!req(url));
});
test("bypass personalized, mutation, partial and React navigation requests", () => {
  for (const header of [
    "cookie",
    "authorization",
    "next-action",
    "rsc",
    "next-router-state-tree",
    "range",
    "x-zenso-render",
  ])
    assert.ok(!req("/", { [header]: "1" }));
  assert.ok(!req("/", { accept: "text/x-component" }));
  assert.ok(!req("/", {}, "POST"));
});

import { once } from "node:events";
import { createServer } from "node:http";
import { burstHandler } from "../scripts/burst.mjs";
test("concurrent HTML never inherits a personalized response or a Set-Cookie", async (t) => {
  let renders = 0;
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const port = server.address().port;
  server.on(
    "request",
    burstHandler((req, res) => {
      ++renders;
      const value = req.headers.cookie || "anonymous";
      res.setHeader("Content-Type", "text/html");
      if (req.headers.cookie) res.setHeader("Set-Cookie", "private=yes");
      setTimeout(() => res.end("<html>" + value + "</html>"), 75);
    }, port),
  );
  const read = async (cookie) => {
    const res = await fetch("http://127.0.0.1:" + port + "/", {
      headers: { accept: "text/html", ...(cookie ? { cookie } : {}) },
    });
    if (!cookie) assert.equal(res.headers.get("set-cookie"), null);
    assert.equal(
      await res.text(),
      "<html>" + (cookie || "anonymous") + "</html>",
    );
  };
  await Promise.all([
    read("bag=first"),
    ...Array.from({ length: 12 }, () => read()),
    read("bag=second"),
  ]);
  assert.ok(renders < 14);
});
