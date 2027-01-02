import { readFile, readdir, stat } from "node:fs/promises";
import { join, extname } from "node:path";
import { gzip } from "node:zlib";
import { promisify } from "node:util";
const compress = promisify(gzip);
const mime = {
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
};
// Preload only files enumerated at startup. No request path is resolved on disk.
export async function staticHandler(next) {
  const assets = new Map();
  let remaining = 16 * 1024 * 1024;
  async function scan(folder, prefix, build) {
    for (const item of await readdir(folder, { withFileTypes: true })) {
      const path = join(folder, item.name),
        url = prefix + "/" + item.name;
      if (item.isDirectory()) {
        await scan(path, url, build);
        continue;
      }
      const ext = extname(item.name);
      if (!item.isFile() || !mime[ext] || (!build && ext !== ".webp")) continue;
      const { size } = await stat(path);
      if (size > remaining || size > 1024 * 1024) continue;
      const body = await readFile(path);
      const zipped =
        ext === ".css" || ext === ".js"
          ? await compress(body, { level: 4 })
          : null;
      remaining -= body.length + (zipped?.length ?? 0);
      assets.set(url, { body, zipped, type: mime[ext], build });
    }
  }
  await scan(".next/static", "/_next/static", true);
  await scan("public", "", false);
  return (req, res) => {
    const h = req.headers;
    if (
      req.method !== "GET" ||
      h.range ||
      h["if-none-match"] ||
      h["if-modified-since"]
    )
      return next(req, res);
    const asset = assets.get(
      req.url.replace(/%5B/gi, "[").replace(/%5D/gi, "]"),
    );
    if (!asset) return next(req, res);
    const gzip =
      asset.zipped &&
      h["accept-encoding"]?.split(",").some((x) => x.trim() === "gzip");
    const data = gzip ? asset.zipped : asset.body;
    if (gzip) res.setHeader("Content-Encoding", "gzip");
    res.writeHead(200, {
      "Content-Type": asset.type,
      "Content-Length": data.length,
      "Cache-Control": asset.build
        ? "public, max-age=31536000, immutable"
        : "public, max-age=0, must-revalidate",
      Vary: "Accept-Encoding",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(data);
  };
}
