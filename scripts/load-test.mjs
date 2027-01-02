// This runner only launches and queries an isolated demo on loopback.
import { fork } from "node:child_process";
import { get } from "node:http";
import { once } from "node:events";
import { performance } from "node:perf_hooks";
import { createServer } from "node:net";
const bind = createServer().listen(0, "127.0.0.1");
await once(bind, "listening");
const port = bind.address().port;
await new Promise((done) => bind.close(done));
const proc = fork(
  new URL("./server.mjs", import.meta.url),
  ["--demo", ...(process.argv.includes("--baseline") ? ["--baseline"] : [])],
  { env: { ...process.env, PORT: String(port) } },
);
const paths = [
  ["/", "Oatmeal Hoodie"],
  ["/collections", "Stone Camp Shirt"],
  ["/products", "Midnight Bomber"],
  ["/collections/shirts", "Bone Overshirt"],
  ["/products/stone-camp-shirt", "Stone Camp Shirt"],
  ["/products?edit=sale", "Rust Corduroy Jacket"],
  ["/brands", "Studio 08"],
];
function visit([path, marker]) {
  const start = performance.now();
  return new Promise((resolve) => {
    const done = (err) => resolve({ ms: performance.now() - start, err });
    const req = get(
      {
        host: "127.0.0.1",
        port,
        path,
        agent: false,
        headers: { accept: "text/html" },
      },
      (res) => {
        let found = false,
          demo = false,
          tail = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          const block = tail + chunk;
          found ||= block.includes(marker);
          demo ||= block.includes("Demo store");
          tail = block.slice(-64);
        });
        res.on("error", (e) => done(e.code || "response"));
        res.on("end", () =>
          done(
            res.statusCode !== 200
              ? String(res.statusCode)
              : !found || !demo
                ? "missing demo content"
                : null,
          ),
        );
      },
    );
    req.setTimeout(90000, () => req.destroy(Error("timeout")));
    req.on("error", (e) => done(e.code || e.message));
  });
}
async function measure(name, requests) {
  const start = performance.now();
  const results = await Promise.all(requests.map(visit));
  const times = results.map((x) => x.ms).sort((a, b) => a - b);
  const errors = results.filter((x) => x.err);
  const pct = (p) => Math.round(times[Math.ceil(p * times.length) - 1]);
  console.log(
    JSON.stringify({
      name,
      requests: times.length,
      failures: errors.length,
      firstError: errors[0]?.err,
      p50: pct(0.5),
      p95: pct(0.95),
      p99: pct(0.99),
      max: pct(1),
      elapsedMs: Math.round(performance.now() - start),
    }),
  );
  if (errors.length) process.exitCode = 1;
}
try {
  await new Promise((ok, fail) => {
    const timer = setTimeout(() => fail(Error("startup timeout")), 30000);
    proc.once("message", (msg) => {
      clearTimeout(timer);
      if (msg === "ready") ok();
      else fail(Error("startup"));
    });
    proc.once("exit", () => {
      clearTimeout(timer);
      fail(Error("server stopped"));
    });
  });
  await measure("cold-home", [paths[0]]);
  if (process.exitCode) throw Error("Check the demo before running load tests");
  await measure("home-burst", Array(1000).fill(paths[0]));
  await measure("health-after", [paths[0]]);
  if (!process.argv.includes("--home-only")) {
    await measure(
      "mixed-burst",
      Array.from({ length: 1000 }, (_, i) => paths[i % paths.length]),
    );
    await measure("recovery", [paths[0]]);
  }
} finally {
  proc.kill();
}
