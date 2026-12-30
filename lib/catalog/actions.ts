"use server";
import { revalidatePath, updateTag } from "next/cache";
import { checkRole } from "@/lib/auth/check-role";
import { createClient } from "@/lib/supabase/server";
import { mutation } from "./schema";
import { Problem, uploads, removeFiles } from "./media";
function check(error: { code: string; message: string } | null) {
  if (!error) return;
  const messages: Record<string, string> = {
    "23505": "Duplicate SKU, slug or size and colour. Use unique values.",
    "23503": "This record is in use. Reassign its products before deleting.",
    "23514": "Check prices, stock and variant values.",
    "40001":
      "This record changed or the quantity is unchanged. Refresh and retry.",
    PGRST116: "Record changed or removed. Refresh and retry.",
    "42501": "You do not have permission to do that.",
  };
  throw new Problem(
    messages[error.code] ?? "Unable to save. Check your connection and retry.",
  );
}
export async function save(form: FormData) {
  await checkRole("admin", "products");
  const db = await createClient(true);
  const old: string[] = [],
    created: string[] = [];
  const media = uploads(db, form, old, created);
  let id: string | undefined,
    committed = false,
    uncertain = false;
  try {
    const result = mutation.safeParse(JSON.parse(String(form.get("change"))));
    if (!result.success) {
      const issue = result.error.issues[0];
      return { error: issue.path.slice(1).join(" ") + " · " + issue.message };
    }
    const change = result.data;
    const d = change.data;
    if (change.op === "stock") {
      const s = change.data;
      check(
        (
          await db.rpc("set_inventory", {
            variant: s.id,
            expected: s.updated_at,
            quantity: s.quantity,
            note: s.reason,
          })
        ).error,
      );
    } else if (change.op === "toggle") {
      const t = change.data;
      check(
        (
          await db
            .from(t.table)
            .update({ is_active: t.active })
            .eq("id", t.id)
            .eq("updated_at", t.updated_at)
            .select("id")
            .single()
        ).error,
      );
    } else {
      const table =
        change.op === "delete"
          ? change.data.table
          : change.op === "product"
            ? "products"
            : "categories";
      if (d.id) {
        if (!d.updated_at)
          throw new Problem("Refresh to load the latest version.");
        if (table === "products") {
          const { data, error } = await db
            .from("products")
            .select("product_images(image_url),product_3d_assets(model_url)")
            .eq("id", d.id)
            .eq("updated_at", d.updated_at)
            .single();
          check(error);
          if (data)
            old.push(
              ...data.product_images.map((i) => i.image_url),
              ...data.product_3d_assets.map((i) => i.model_url),
            );
        } else {
          const { data, error } = await db
            .from("categories")
            .select("image_url")
            .eq("id", d.id)
            .eq("updated_at", d.updated_at)
            .single();
          check(error);
          if (data?.image_url) old.push(data.image_url);
        }
      }
      if (change.op === "delete") {
        const t = change.data;
        check(
          (
            await db
              .from(t.table)
              .delete()
              .eq("id", t.id)
              .eq("updated_at", t.updated_at)
              .select("id")
              .single()
          ).error,
        );
      } else if (change.op === "category") {
        const { id: cid, updated_at, ...c } = change.data;
        if (c.image_url)
          c.image_url = await media.resolve("category-images", c.image_url);
        const q = db.from("categories");
        uncertain = true;
        const r = await (
          cid
            ? q.update(c).eq("id", cid).eq("updated_at", updated_at!)
            : q.insert(c)
        )
          .select("id")
          .single();
        uncertain = !!r.error && !r.error.code;
        check(r.error);
        id = r.data?.id;
      } else {
        const p = change.data;
        for (const i of p.images)
          i.image_url = await media.resolve("product-images", i.image_url);
        if (p.model) {
          const slot = p.model.model_url;
          const url = await media.resolve("product-3d-models", slot);
          if (old.includes(url)) {
            const { data, error } = await db
              .from("product_3d_assets")
              .select("format,filename,file_size")
              .eq("product_id", p.id!)
              .eq("model_url", url)
              .single();
            check(error);
            if (data) Object.assign(p.model, data);
          } else {
            const file = form.get(slot) as File;
            p.model.filename = file.name.slice(-200);
            p.model.file_size = file.size;
            p.model.format = url.endsWith(".glb") ? "glb" : "gltf";
          }
          p.model.model_url = url;
        }
        uncertain = true;
        const r = await db.rpc("save_catalog_product", { payload: p });
        uncertain = !!r.error && !r.error.code;
        check(r.error);
        id = r.data ?? undefined;
      }
    }
    committed = true;
    updateTag("storefront");
    const warning = await removeFiles(
      db,
      old.filter((x) => !media.keep.has(x)),
    );
    revalidatePath("/", "layout");
    return {
      id,
      warning: warning ? "Saved. Storage cleanup needs review." : "",
    };
  } catch (e) {
    const orphan = !committed && !uncertain && (await removeFiles(db, created));
    return {
      error: uncertain
        ? "Save status unknown. Reload before retrying."
        : (e instanceof Problem
            ? e.message
            : "Could not save. Please check your connection.") +
          (orphan ? " Check storage for unused uploads." : ""),
    };
  }
}
