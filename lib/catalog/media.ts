import "server-only";
import sharp from "sharp";
import { validateBytes } from "gltf-validator";
import type { createClient } from "@/lib/supabase/server";
type DB = Awaited<ReturnType<typeof createClient>>;
export class Problem extends Error {}
async function prepare(file: File, model: boolean) {
  if (!file.size || file.size > (model ? 25 : 5) * 1048576)
    throw new Problem(model ? "Model limit is 25 MB." : "Image limit is 5 MB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!model) {
    try {
      const image = sharp(bytes, {
        limitInputPixels: 32000000,
        failOn: "warning",
      });
      const { format } = await image.metadata();
      if (
        !format ||
        !["jpeg", "webp", "png"].includes(format) ||
        file.type !== "image/" + format
      )
        throw Error();
      const body = await image
        .rotate()
        .resize({
          width: 2000,
          height: 2400,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 84 })
        .toBuffer();
      if (body.length > 5242880) throw Error();
      return { body, ext: "webp", type: "image/webp" };
    } catch {
      throw new Problem(
        "Use a valid JPEG, PNG or WebP up to 5 MB and 32 megapixels.",
      );
    }
  }
  try {
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext !== "glb" && ext !== "gltf") throw Error();
    if (
      ext === "glb" &&
      (bytes.toString("ascii", 0, 4) !== "glTF" ||
        bytes.readUInt32LE(8) !== bytes.length ||
        bytes.readUInt32LE(16) !== 0x4e4f534a)
    )
      throw Error();
    const json = JSON.parse(
      ext === "glb"
        ? bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12))
        : bytes.toString("utf8"),
      (key, value) => {
        if (
          key === "uri" &&
          (typeof value !== "string" ||
            !/^data:(application\/(octet-stream|gltf-buffer)|image\/(png|jpeg|webp));base64,/i.test(
              value,
            ))
        )
          throw Error();
        return value;
      },
    );
    if (
      !json.meshes?.length ||
      !json.scenes?.length ||
      json.asset?.version !== "2.0"
    )
      throw Error();
    const report = await validateBytes(bytes, {
      format: ext,
      maxIssues: 100,
      externalResourceFunction: () => Promise.reject(Error()),
    });
    if (report.issues.numErrors) throw Error();
    return {
      body: bytes,
      ext,
      type: ext === "glb" ? "model/gltf-binary" : "model/gltf+json",
    };
  } catch {
    throw new Problem(
      "Use a valid, self-contained GLB or glTF 2.0 model with a scene and mesh. Embed all textures and buffers.",
    );
  }
}
export async function removeFiles(db: DB, urls: string[]) {
  const results = await Promise.allSettled(
    urls.map(async (url) => {
      const [, media, bucket, folder, file] = url.split("/");
      if (
        media !== "media" ||
        folder !== "published" ||
        !["product-images", "category-images", "product-3d-models"].includes(
          bucket,
        ) ||
        !file
      )
        return;
      const { error } = await db.storage
        .from(bucket)
        .remove([folder + "/" + file]);
      if (error) throw error;
    }),
  );
  return results.some((x) => x.status === "rejected");
}
export function uploads(
  db: DB,
  form: FormData,
  existing: string[],
  created: string[],
) {
  const keep = new Set<string>();
  return {
    keep,
    async resolve(bucket: string, slot: string) {
      if (
        existing.includes(slot) &&
        slot.startsWith("/media/" + bucket + "/")
      ) {
        keep.add(slot);
        return slot;
      }
      const file = form.get(slot);
      if (!slot.startsWith("upload-") || !(file instanceof File))
        throw new Problem("Choose the file again.");
      const { body, type, ext } = await prepare(
        file,
        bucket === "product-3d-models",
      );
      const path = "published/" + crypto.randomUUID() + "." + ext;
      const { error } = await db.storage
        .from(bucket)
        .upload(path, body, { contentType: type, upsert: false });
      if (error)
        throw new Problem(
          "Storage rejected the file. Check its format and size, then retry.",
        );
      const url = "/media/" + bucket + "/" + path;
      created.push(url);
      return url;
    },
  };
}
