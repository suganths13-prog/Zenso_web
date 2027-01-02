"use client";
import { brandOf } from "@/lib/shop/filter";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  kinds,
  sizes,
  colours,
  slugify,
  discount,
  type Product,
  type Variant,
} from "@/lib/catalog/schema";
import { Preview } from "@/components/catalog/Shared";
import { useCatalog } from "./useCatalog";
const blank: Product = {
  name: "",
  slug: "",
  sku: "",
  category_id: "",
  short_description: "",
  description: "",
  base_price: 0,
  sale_price: null,
  tax_percent: null,
  material: "",
  fit: "",
  fabric: "",
  care: "",
  tags: [],
  is_active: false,
  is_featured: false,
  new_arrival: true,
  images: [],
  variants: [],
  model: null,
};
export default function Editor({
  initial,
  categories,
}: {
  initial?: Product;
  categories: { id: string; name: string; is_active: boolean }[];
}) {
  const [p, set] = useState<Product>(initial ?? blank),
    [custom, lock] = useState(!!initial),
    [brand, setBrand] = useState(brandOf(p)),
    [tags, setTags] = useState(
      p.tags.filter((t) => !/^brand:/i.test(t)).join(", "),
    );
  const [kind, choose] = useState<(typeof kinds)[number]>("front");
  const { run, attach, urls, pending, notice } = useCatalog();
  const router = useRouter();
  function patch(next: Partial<Product>) {
    set((x) => ({ ...x, ...next }));
  }
  function variant(i: number, next: Partial<Variant>) {
    patch({
      variants: p.variants.map((x, k) => (i === k ? { ...x, ...next } : x)),
    });
  }
  function move(i: number, to: number) {
    const images = p.images.slice();
    images.splice(to, 0, ...images.splice(i, 1));
    patch({ images });
  }
  const cat = categories.find((c) => c.id === p.category_id);
  function field(
    key:
      | "name"
      | "slug"
      | "sku"
      | "material"
      | "fit"
      | "fabric"
      | "short_description",
    label: string,
  ) {
    return (
      <label>
        {label}
        <input
          required={["name", "slug", "sku"].includes(key)}
          value={p[key]}
          onChange={(e) => {
            const v = e.target.value;
            if (key === "slug") lock(!!v);
            patch({
              [key]: v,
              ...(key === "name" && !custom ? { slug: slugify(v) } : {}),
            });
          }}
        />
      </label>
    );
  }
  return (
    <form
      className="catalog editor"
      onSubmit={(e) => {
        e.preventDefault();
        if (
          initial?.is_active &&
          !p.is_active &&
          !confirm("Deactivate this product and hide it from the storefront?")
        )
          return;
        run(
          {
            op: "product",
            data: {
              ...p,
              tags: [
                "brand:" + brand.trim(),
                ...tags
                  .split(",")
                  .map((t) => t.trim())
                  .filter((t) => t && !/^brand:/i.test(t)),
              ],
            },
          },
          (id) => router.replace("/admin/products/" + id + "?saved=1"),
        );
      }}
    >
      {notice}
      <fieldset disabled={pending} className="min-w-0 grid gap-5">
        <section className="box">
          <h2>Basic information</h2>
          <div className="fields">
            {field("name", "Product name")}
            {field("slug", "Slug")}
            {field("sku", "Product SKU")}
            <label>
              Category
              <select
                required
                value={p.category_id}
                onChange={(e) => patch({ category_id: e.target.value })}
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option value={c.id} key={c.id}>
                    {c.name}
                    {c.is_active ? "" : " · inactive"}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {field("short_description", "Short description")}
          <label>
            Full description
            <textarea
              value={p.description}
              onChange={(e) => patch({ description: e.target.value })}
            />
          </label>
        </section>
        <section className="box">
          <h2>Pricing · INR</h2>
          <div className="fields">
            {(
              [
                ["base_price", "Base price"],
                ["sale_price", "Sale price"],
                ["tax_percent", "Included tax (%)"],
              ] as const
            ).map(([k, l]) => (
              <label key={k}>
                {l}
                <input
                  type="number"
                  step=".01"
                  min="0"
                  required={k === "base_price"}
                  max={k === "tax_percent" ? 100 : undefined}
                  value={p[k] ?? ""}
                  onChange={(e) =>
                    patch({
                      [k]: e.target.value === "" ? null : +e.target.value,
                    })
                  }
                />
              </label>
            ))}
            <p className="self-center">Discount · {discount(p)}%</p>
          </div>
        </section>
        <section className="box">
          <h2>Details</h2>
          <div className="fields">
            <label>
              Brand
              <input
                required
                maxLength={54}
                pattern=".*\S.*"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
              />
            </label>
            {field("material", "Material")}
            {field("fit", "Fit")}
            {field("fabric", "Fabric information")}
            <label>
              Tags, comma separated
              <input value={tags} onChange={(e) => setTags(e.target.value)} />
            </label>
          </div>
          <label>
            Care instructions
            <textarea
              value={p.care}
              onChange={(e) => patch({ care: e.target.value })}
            />
          </label>
          <div className="flex flex-wrap gap-5">
            {(
              [
                ["is_active", "Active"],
                ["is_featured", "Featured"],
                ["new_arrival", "New arrival"],
              ] as const
            ).map(([k, l]) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={p[k]}
                  onChange={(e) => patch({ [k]: e.target.checked })}
                />
                {l}
              </label>
            ))}
          </div>
          {!cat?.is_active && cat && (
            <p>Activate this category before publishing.</p>
          )}
        </section>
        <section className="box">
          <h2>Images</h2>
          <small>
            JPEG, PNG or WebP · 5 MB each · First image is the cover.
          </small>
          <div className="fields">
            <label>
              View
              <select
                value={kind}
                onChange={(e) => choose(e.target.value as typeof kind)}
              >
                {kinds.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label>
              Add images
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const images = p.images.slice();
                  for (const f of Array.from(e.target.files ?? [])) {
                    const key = attach(f);
                    if (key) images.push({ image_type: kind, image_url: key });
                  }
                  patch({ images });
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          {p.images.map((image, i) => (
            <div key={image.image_url} className="line flex-wrap">
              <img
                className="size-16 object-cover rounded"
                alt={image.image_type}
                src={urls[image.image_url] ?? image.image_url}
              />
              <span>{image.image_type}</span>
              <button
                type="button"
                disabled={!i}
                onClick={() => move(i, i - 1)}
              >
                Earlier
              </button>
              <button
                type="button"
                disabled={i === p.images.length - 1}
                onClick={() => move(i, i + 1)}
              >
                Later
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirm("Remove this image on save?"))
                    patch({ images: p.images.filter((x) => x !== image) });
                }}
              >
                Remove image
              </button>
            </div>
          ))}
        </section>
        <section className="box">
          <h2>Size and colour</h2>
          <datalist id="colours">
            {colours.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </datalist>
          {!p.variants.length && <p>Choose only the combinations you sell.</p>}
          {p.variants.map((v, i) => (
            <div className="fields border-b border-light pb-4 mb-4" key={i}>
              <label>
                Size
                <select
                  value={v.size}
                  onChange={(e) =>
                    variant(i, { size: e.target.value as Variant["size"] })
                  }
                >
                  {sizes.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Colour
                <input
                  required
                  list="colours"
                  value={v.colour}
                  onChange={(e) => variant(i, { colour: e.target.value })}
                />
              </label>
              <label>
                Variant SKU
                <input
                  required
                  value={v.sku}
                  onChange={(e) => variant(i, { sku: e.target.value })}
                />
              </label>
              <label>
                Stock quantity
                <input
                  type="number"
                  min={0}
                  required
                  defaultValue={v.stock_quantity}
                  key={v.id ?? "qty" + p.variants.length}
                  onChange={(e) =>
                    variant(i, { stock_quantity: +e.target.value })
                  }
                />
              </label>
              <label>
                Price adjustment
                <input
                  type="number"
                  step=".01"
                  required
                  defaultValue={v.price_adjustment}
                  key={v.id ?? "adj" + p.variants.length}
                  onChange={(e) =>
                    variant(i, { price_adjustment: +e.target.value })
                  }
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={v.is_active}
                  onChange={(e) => variant(i, { is_active: e.target.checked })}
                />
                Active variant
              </label>
              <button
                type="button"
                onClick={() => {
                  if (
                    confirm(
                      "Remove this combination and its cart entries on save?",
                    )
                  )
                    patch({ variants: p.variants.filter((x) => x !== v) });
                }}
              >
                Remove variant
              </button>
            </div>
          ))}
          <button
            className="minor"
            type="button"
            onClick={() =>
              patch({
                variants: [
                  ...p.variants,
                  {
                    size: "M",
                    colour: "Black",
                    sku: "",
                    stock_quantity: 0,
                    price_adjustment: 0,
                    is_active: true,
                  },
                ],
              })
            }
          >
            + Add variant
          </button>
        </section>
        <section className="box">
          <h2>3D model</h2>
          <small>Self-contained GLB or GLTF · 25 MB maximum</small>
          <label>
            {p.model ? "Replace model" : "Choose model"}
            <input
              type="file"
              accept=".glb,.gltf"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (
                  !file ||
                  (p.model && !confirm("Replace the existing model on save?"))
                )
                  return;
                const key = attach(file, true);
                if (key)
                  patch({
                    model: {
                      model_url: key,
                      filename: file.name,
                      file_size: file.size,
                      format: file.name.toLowerCase().endsWith(".glb")
                        ? "glb"
                        : "gltf",
                    },
                  });
              }}
            />
          </label>
          {p.model && (
            <>
              <p>
                {p.model.filename} · {(p.model.file_size / 1024).toFixed(1)} KB
                ·{" "}
                {urls[p.model.model_url]
                  ? "Pending validation and upload"
                  : "Uploaded"}
              </p>
              <button
                type="button"
                onClick={() => {
                  if (confirm("Remove model on save?")) patch({ model: null });
                }}
              >
                Remove model
              </button>
            </>
          )}
        </section>
        <div className="flex items-center gap-5">
          <button className="action" type="submit">
            {pending ? "Saving…" : "Save product"}
          </button>
          <Link href="/admin/products">Cancel</Link>
        </div>
      </fieldset>
      <aside className="box self-start xl:sticky xl:top-6 min-w-0">
        <h2>Storefront preview</h2>
        <Preview
          p={{
            ...p,
            model: p.model && urls[p.model.model_url] ? null : p.model,
          }}
          category={cat?.name ?? "Uncategorised"}
          urls={urls}
        />
      </aside>
    </form>
  );
}
