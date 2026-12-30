import { createClient } from "@/lib/supabase/server";
import { NextRequest } from "next/server";
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ bucket: string; file: string }> },
) {
  const { bucket, file } = await params;
  if (
    !["product-images", "category-images", "product-3d-models"].includes(
      bucket,
    ) ||
    !/^[-a-f0-9]{36}\.(webp|glb|gltf)$/.test(file)
  )
    return new Response(null, { status: 404 });
  const client = await createClient();
  const { data, error } = await client.storage
    .from(bucket)
    .download("published/" + file);
  if (error || !data)
    return new Response(null, {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  return new Response(data, {
    headers: {
      "Content-Type": file.endsWith("webp")
        ? "image/webp"
        : file.endsWith("glb")
          ? "model/gltf-binary"
          : "model/gltf+json",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
