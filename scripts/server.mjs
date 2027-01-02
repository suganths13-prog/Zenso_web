import { staticHandler } from "./static.mjs";
import { burstHandler } from "./burst.mjs";
import { createServer } from "node:http";
import { parseArgs } from "node:util";
process.env.NODE_ENV = "production";
const { values } = parseArgs({
  options: {
    demo: { type: "boolean" },
    baseline: { type: "boolean" },
    port: { type: "string", short: "p" },
    hostname: { type: "string", short: "H" },
  },
});
const demo = values.demo;
if (demo) await (await import("./demo.mjs")).startDemo();
else delete process.env.ZENSO_DEMO_PORT;
const { default: next } = await import("next");
const port = Number(values.port || process.env.PORT || 3000);
const hostname = demo ? "127.0.0.1" : values.hostname || "0.0.0.0";
const app = next({ dev: false, hostname, port });
await app.prepare();
const handle = app.getRequestHandler();
const server = createServer(
  values.baseline || !["127.0.0.1", "0.0.0.0"].includes(hostname)
    ? handle
    : await staticHandler(burstHandler(handle, port)),
);
server.listen({ port, host: hostname, backlog: 2048 }, () => {
  console.log(
    "ZENSO " +
      (demo ? "demo" : "production") +
      " http://" +
      hostname +
      ":" +
      port,
  );
  process.send?.("ready");
});
