import { get } from "node:http";
import { gzip } from "node:zlib";
import { promisify } from "node:util";
const compress = promisify(gzip);
const publicPage =
  /^\/(?:brands|lookbook|collections|products|(?:collections|products)\/[a-z0-9-]{1,150}|products\?edit=(?:new|sale|best|trending))?$/;

export function eligible({ method, url, headers: h }) {
  return (
    method === "GET" &&
    publicPage.test(url) &&
    h.accept?.includes("text/html") &&
    ![
      "cookie",
      "authorization",
      "range",
      "rsc",
      "next-action",
      "next-router-state-tree",
      "next-router-prefetch",
      "x-zenso-render",
      "if-none-match",
      "if-modified-since",
    ].some((name) => name in h)
  );
}

// Always render a clean request to a fixed loopback origin. No visitor headers
// or host are forwarded. Do not reuse redirects, session writes or errors.
function render(port, path) {
  return new Promise((resolve, reject) => {
    const request = get(
      {
        host: "127.0.0.1",
        port,
        path,
        headers: {
          accept: "text/html",
          "x-zenso-render": "1",
          "accept-encoding": "identity",
        },
      },
      (response) => {
        const headers = response.headers;
        if (
          response.statusCode !== 200 ||
          headers["set-cookie"] ||
          headers["content-encoding"] ||
          !headers["content-type"]?.startsWith("text/html")
        ) {
          response.resume();
          resolve(null);
          return;
        }
        const chunks = [];
        let size = 0;
        response.on("error", reject);
        response.on("data", (chunk) => {
          size += chunk.length;
          if (size > 1024 * 1024)
            response.destroy(Error("Page exceeds reusable size"));
          else chunks.push(chunk);
        });
        response.on("end", () => {
          const body = Buffer.concat(chunks);
          if (
            !response.complete ||
            !body.includes("</html>") ||
            body.includes("NEXT_REDIRECT") ||
            body.includes("temporarily unavailable") ||
            body.includes("Unable to load this page") ||
            body.includes("The catalogue is unavailable")
          )
            return resolve(null);
          const safe = {
            "content-type": headers["content-type"],
            "cache-control": "private, no-store",
            vary: "Accept-Encoding, Cookie, Authorization, RSC, Next-Router-State-Tree, Next-Router-Prefetch",
          };
          for (const key of [
            "x-frame-options",
            "x-content-type-options",
            "referrer-policy",
            "content-security-policy",
            "permissions-policy",
            "strict-transport-security",
            "link",
          ])
            if (headers[key]) safe[key] = headers[key];
          resolve({ body, headers: safe });
        });
      },
    );
    request.on("error", reject);
    request.setTimeout(15000, () => request.destroy(Error("Render timeout")));
  });
}
export function burstHandler(handle, port) {
  const active = new Map();
  return async (req, res) => {
    if (!eligible(req)) return handle(req, res);
    const key = req.url;
    let entry = active.get(key);
    if (!entry) {
      // Keep streaming Next.js normally on an isolated visit. Only concurrent
      // arrivals share the separate anonymous render, for at most one extra second.
      if (active.size >= 32) return handle(req, res);
      entry = {};
      active.set(key, entry);
      res.once("close", () => {
        if (!entry.pending) active.delete(key);
      });
      return handle(req, res);
    }
    entry.pending ??= render(port, key)
      .catch(() => null)
      .then((page) => {
        const expire = () => active.delete(key);
        if (page) setTimeout(expire, 1000).unref();
        else expire();
        return page;
      });
    const page = await entry.pending;
    if (res.destroyed) return;
    if (!page) return handle(req, res);
    const headers = { ...page.headers };
    let body = page.body;
    if (
      req.headers["accept-encoding"]
        ?.split(",")
        .some((x) => x.trim() === "gzip")
    ) {
      page.compressed ??= compress(body, { level: 4 }).catch(() => null);
      const encoded = await page.compressed;
      if (encoded) {
        body = encoded;
        headers["content-encoding"] = "gzip";
      }
    }
    headers["content-length"] = body.length;
    res.writeHead(200, headers);
    res.end(body);
  };
}
