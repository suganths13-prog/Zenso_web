"use client";
import { Children, cloneElement, useState, type ReactElement } from "react";
import Link from "next/link";
import { useCatalog } from "./useCatalog";
import type { Catalog, Item, readHistory } from "@/lib/catalog/read";
import { money, stock, slugify, type Category } from "@/lib/catalog/schema";
import { Picture } from "@/components/catalog/Shared";
import { Metric, Box } from "@/components/ui/Data";
import { Boxes, Shirt, Tags, TriangleAlert } from "lucide-react";
const blank: Category = {
  name: "",
  slug: "",
  description: "",
  display_order: 0,
  image_url: null,
  is_active: true,
};
const date = (v: string) =>
  new Date(v).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
export const count = (p: Item) =>
  p.variants.reduce((n, v) => n + v.stock_quantity, 0);
type History = Awaited<ReturnType<typeof readHistory>>;
function Grid<T>({
  rows,
  labels,
  render,
}: {
  rows: T[];
  labels: string[];
  render: (r: T) => ReactElement<{ children: React.ReactNode }>;
}) {
  const [page, go] = useState(0);
  const end = Math.ceil(rows.length / 10) - 1,
    current = Math.min(page, end);
  if (!rows.length)
    return <p className="py-10 text-center">No matching records.</p>;
  return (
    <>
      <div className="overflow-auto">
        <table>
          <thead>
            <tr>
              {labels.map((l) => (
                <th key={l}>{l}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(10 * current, 10 * current + 10).map((item) => {
              const row = render(item);
              return cloneElement(
                row,
                {},
                Children.map(row.props.children, (cell, index) =>
                  cloneElement(cell as ReactElement<Record<string, unknown>>, {
                    "data-label": labels[index],
                  }),
                ),
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between gap-2 mt-5">
        <small>
          {rows.length} records · Page {current + 1} of {end + 1}
        </small>
        <div className="flex gap-4">
          <button disabled={!current} onClick={() => go(current - 1)}>
            Previous
          </button>
          <button disabled={current === end} onClick={() => go(current + 1)}>
            Next
          </button>
        </div>
      </div>
    </>
  );
}
export default function Manager({
  catalog,
  section,
  history = [],
  query = "",
  filter = "",
}: {
  catalog: Catalog;
  section: string;
  history?: History;
  query?: string;
  filter?: string;
}) {
  const { products, categories } = catalog;
  const [q, search] = useState(query),
    [status, setStatus] = useState(""),
    [group, setGroup] = useState(""),
    [availability, setStock] = useState(filter),
    [sort, order] = useState("Newest");
  const [cat, edit] = useState<Category | null>(null),
    [custom, lock] = useState(false);
  const [selected, select] = useState(""),
    [log, show] = useState("");
  const { run, pending, attach, urls, notice, notify } = useCatalog();
  const match = (s: string) => s.toLowerCase().includes(q.toLowerCase().trim());
  const inventory = section === "inventory",
    groups = section === "categories",
    rack = section === "clothing-rack";
  const variants = products.flatMap((p) =>
    p.variants.map((v) => ({ ...v, p })),
  );
  const found = products.filter(
    (p) =>
      match([p.name, p.sku, ...p.variants.map((v) => v.sku)].join(" ")) &&
      (!group || p.category_id === group) &&
      (!status || p.is_active === (status === "Active")) &&
      (!availability ||
        (availability === "Available"
          ? count(p) > 0
          : stock(count(p)) === availability)),
  );
  if (sort !== "Newest")
    found.sort(
      (a, b) =>
        ((a.sale_price ?? a.base_price) - (b.sale_price ?? b.base_price)) *
        (sort === "Lowest price" ? 1 : -1),
    );
  const items = variants.filter(
    (v) =>
      match(v.p.name + " " + v.p.sku + " " + v.sku) &&
      (!availability || stock(v.stock_quantity) === availability),
  );
  const active = items.find((v) => v.id === selected);
  const table = groups ? "categories" : "products";
  function actions(x: Item | Catalog["categories"][number]) {
    const label = x.is_active ? "Deactivate" : "Activate";
    const key = { table, id: x.id, updated_at: x.updated_at } as const;
    return (
      <div className="flex flex-wrap gap-3">
        {"variants" in x ? (
          <>
            <Link href={"/admin/products/" + x.id}>View</Link>
            <Link href={"/admin/products/" + x.id + "?edit=1"}>Edit</Link>
          </>
        ) : (
          <button
            onClick={() => {
              edit(x);
              lock(true);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            Edit
          </button>
        )}
        <button
          onClick={() => {
            if (
              !x.is_active ||
              confirm("Hide " + x.name + " from the storefront?")
            )
              run({ op: "toggle", data: { ...key, active: !x.is_active } });
          }}
        >
          {label}
        </button>
        <button
          disabled={pending}
          onClick={() => {
            if (groups && products.some((p) => p.category_id === x.id))
              return notify("Reassign products before deleting this category.");
            if (
              confirm(
                "Permanently delete " +
                  x.name +
                  " and its associated media" +
                  (groups
                    ? "?"
                    : " and variants? Cart entries will also be removed."),
              )
            )
              run({ op: "delete", data: key });
          }}
        >
          Delete
        </button>
      </div>
    );
  }
  function dropdown(
    title: string,
    val: string,
    change: (v: string) => void,
    opts: string[],
  ) {
    return (
      <select
        aria-label={title}
        value={val}
        onChange={(e) => change(e.target.value)}
      >
        {opts.map((x) => (
          <option key={x} value={x}>
            {x || title}
          </option>
        ))}
      </select>
    );
  }
  const thumb = (p: Item) => (
    <span className="thumb">
      <Picture src={p.images[0]?.image_url} alt={p.name} />
    </span>
  );
  if (section === "dashboard")
    return (
      <div className="catalog grid gap-5">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          <Metric
            label="Active products"
            value={String(products.filter((p) => p.is_active).length)}
            icon={Shirt}
          />
          <Metric
            label="Categories"
            value={String(categories.length)}
            icon={Tags}
          />
          <Metric
            label="Units on hand"
            value={String(products.reduce((s, p) => s + count(p), 0))}
            icon={Boxes}
          />
          <Metric
            label="Variants at 5 or below"
            value={String(variants.filter((v) => v.stock_quantity <= 5).length)}
            icon={TriangleAlert}
          />
        </div>
        <div className="duo">
          <Box title="Latest products">
            {products.slice(0, 6).map((p) => (
              <Link
                className="line"
                key={p.id}
                href={"/admin/products/" + p.id}
              >
                {thumb(p)}
                {p.name}
                <span className="ml-auto">
                  {money(p.sale_price ?? p.base_price)}
                </span>
              </Link>
            ))}
            {!products.length && (
              <p>No products yet. Add your first style to begin.</p>
            )}
            <Link className="action mt-5" href="/admin/products/new">
              + Add product
            </Link>
          </Box>
          <Box title="Stock alerts">
            {variants
              .filter((v) => v.stock_quantity <= 5)
              .slice(0, 6)
              .map((v) => (
                <div className="line" key={v.id}>
                  {v.sku}
                  <span className="badge ml-auto">{v.stock_quantity} left</span>
                </div>
              ))}
            {variants.every((v) => v.stock_quantity > 5) && (
              <p>No current alerts.</p>
            )}
            <Link className="minor mt-4" href="/admin/inventory">
              View inventory
            </Link>
          </Box>
        </div>
      </div>
    );
  const historyRows = history.filter(
    (h) => log === "all" || h.variant_snapshot === log,
  );
  return (
    <div className="catalog grid gap-5">
      {notice}
      <section className="box tools">
        <input
          aria-label="Search"
          placeholder={groups ? "Search categories" : "Search product or SKU"}
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        {!groups && !inventory && (
          <>
            <select
              aria-label="Category"
              value={group}
              onChange={(e) => setGroup(e.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {dropdown("All statuses", status, setStatus, [
              "",
              "Active",
              "Inactive",
            ])}
            {dropdown("Sort", sort, order, [
              "Newest",
              "Lowest price",
              "Highest price",
            ])}
          </>
        )}
        {!groups &&
          dropdown(
            "All stock",
            availability,
            setStock,
            inventory
              ? ["", "Low stock", "Out of stock", "Normal stock"]
              : ["", "Available", "Out of stock"],
          )}
        {groups ? (
          <button
            className="action"
            onClick={() => {
              edit({ ...blank, display_order: categories.length + 1 });
              lock(false);
            }}
          >
            + Add category
          </button>
        ) : inventory ? (
          <button className="minor" onClick={() => show("all")}>
            Stock history
          </button>
        ) : (
          <Link className="action" href="/admin/products/new">
            + Add product
          </Link>
        )}
      </section>
      {cat && (
        <form
          className="box"
          onSubmit={(e) => {
            e.preventDefault();
            run({ op: "category", data: cat }, () => edit(null));
          }}
        >
          <h2>{cat.id ? "Edit" : "New"} category</h2>
          <div className="fields">
            <label>
              Category name
              <input
                required
                value={cat.name}
                onChange={(e) =>
                  edit({
                    ...cat,
                    name: e.target.value,
                    slug: custom ? cat.slug : slugify(e.target.value),
                  })
                }
              />
            </label>
            <label>
              Slug
              <input
                required
                value={cat.slug}
                onChange={(e) => {
                  lock(!!e.target.value);
                  edit({ ...cat, slug: e.target.value });
                }}
              />
            </label>
            <label>
              Description
              <textarea
                value={cat.description}
                onChange={(e) => edit({ ...cat, description: e.target.value })}
              />
            </label>
            <label>
              Display order
              <input
                type="number"
                required
                min={0}
                value={cat.display_order}
                onChange={(e) =>
                  edit({ ...cat, display_order: +e.target.value })
                }
              />
            </label>
            <label>
              Category image
              <input
                type="file"
                accept="image/jpeg,image/webp,image/png"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    const url = attach(f);
                    if (
                      url &&
                      (!cat.image_url ||
                        confirm("Replace this category image on save?"))
                    )
                      edit({ ...cat, image_url: url });
                  }
                }}
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={cat.is_active}
                onChange={(e) => edit({ ...cat, is_active: e.target.checked })}
              />
              Active
            </label>
          </div>
          {cat.image_url && (
            <div className="line">
              <img
                alt="Category preview"
                className="size-20 object-cover"
                src={urls[cat.image_url] ?? cat.image_url}
              />
              <button
                type="button"
                onClick={() => {
                  if (confirm("Remove category image on save?"))
                    edit({ ...cat, image_url: null });
                }}
              >
                Remove image
              </button>
            </div>
          )}
          <button disabled={pending} className="action mr-5">
            Save category
          </button>
          <button type="button" onClick={() => edit(null)}>
            Cancel
          </button>
        </form>
      )}
      {active && (
        <form
          className="box"
          key={active.id}
          onSubmit={(e) => {
            e.preventDefault();
            const values = new FormData(e.currentTarget);
            run(
              {
                op: "stock",
                data: {
                  id: active.id,
                  updated_at: active.updated_at,
                  quantity: Number(values.get("qty")),
                  reason: String(values.get("reason")),
                },
              },
              () => select(""),
            );
          }}
        >
          <h2>
            {active.sku} · {active.stock_quantity} on hand
          </h2>
          <div className="fields">
            <label>
              New quantity
              <input required type="number" min={0} name="qty" />
            </label>
            <label>
              Reason
              <input required name="reason" maxLength={300} />
            </label>
          </div>
          <button disabled={pending} className="action mr-5">
            Save stock
          </button>
          <button type="button" onClick={() => select("")}>
            Cancel
          </button>
        </form>
      )}
      {log && (
        <section className="box">
          <button className="float-right" onClick={() => show("")}>
            Close
          </button>
          <h2>Stock history</h2>
          <Grid
            rows={historyRows}
            labels={[
              "Date · IST",
              "SKU",
              "Type",
              "Previous",
              "Change",
              "New",
              "Reason",
              "User ID",
            ]}
            render={(h) => (
              <tr key={h.id}>
                <td>{date(h.created_at)}</td>
                <td>{h.sku}</td>
                <td>{h.change_type}</td>
                <td>{h.previous_quantity}</td>
                <td>{h.quantity_change}</td>
                <td>{h.new_quantity}</td>
                <td>{h.reason}</td>
                <td>{h.performed_by ?? "System / deleted"}</td>
              </tr>
            )}
          />
        </section>
      )}
      {rack ? (
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {found.map((p) => (
            <Link className="box" href={"/admin/products/" + p.id} key={p.id}>
              <div className="photo">
                <Picture src={p.images[0]?.image_url} alt={p.name} />
              </div>
              <h2 className="mt-3">{p.name}</h2>
              {p.is_active ? "Active" : "Inactive"} · {count(p)} units
            </Link>
          ))}
          {!found.length && <p>No matching styles.</p>}
        </div>
      ) : (
        <section className="box">
          <fieldset disabled={pending} className="min-w-0">
            {inventory ? (
              <Grid
                rows={items}
                labels={[
                  "Product",
                  "Size",
                  "Colour",
                  "SKU",
                  "Available",
                  "Status",
                  "Updated · IST",
                  "Actions",
                ]}
                render={(v) => (
                  <tr key={v.id}>
                    <td>
                      <div className="flex gap-3 items-center">
                        {thumb(v.p)}
                        {v.p.name}
                      </div>
                    </td>
                    <td>{v.size}</td>
                    <td>{v.colour}</td>
                    <td>{v.sku}</td>
                    <td>{v.stock_quantity}</td>
                    <td>
                      <span className="badge">{stock(v.stock_quantity)}</span>
                      {!v.is_active && " · Inactive"}
                    </td>
                    <td>{date(v.updated_at)}</td>
                    <td>
                      <button
                        onClick={() => {
                          select(v.id);
                          show("");
                          window.scrollTo(0, 0);
                        }}
                      >
                        Adjust
                      </button>{" "}
                      ·{" "}
                      <button
                        onClick={() => {
                          show(v.id);
                          select("");
                          window.scrollTo(0, 0);
                        }}
                      >
                        History
                      </button>
                    </td>
                  </tr>
                )}
              />
            ) : groups ? (
              <Grid
                rows={categories.filter((c) => match(c.name + " " + c.slug))}
                labels={[
                  "Category",
                  "Slug",
                  "Order",
                  "Products",
                  "Status",
                  "Actions",
                ]}
                render={(c) => (
                  <tr key={c.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <span className="thumb">
                          <Picture src={c.image_url} alt={c.name} />
                        </span>
                        {c.name}
                      </div>
                    </td>
                    <td>{c.slug}</td>
                    <td>{c.display_order}</td>
                    <td>
                      {products.filter((p) => p.category_id === c.id).length}
                    </td>
                    <td>{c.is_active ? "Active" : "Inactive"}</td>
                    <td>{actions(c)}</td>
                  </tr>
                )}
              />
            ) : (
              <Grid
                rows={found}
                labels={[
                  "Product",
                  "SKU",
                  "Category",
                  "Base price",
                  "Sale price",
                  "Stock",
                  "Status",
                  "Featured",
                  "Created · IST",
                  "Actions",
                ]}
                render={(p) => (
                  <tr key={p.id}>
                    <td>
                      <Link
                        className="flex items-center gap-3"
                        href={"/admin/products/" + p.id}
                      >
                        {thumb(p)}
                        {p.name}
                      </Link>
                    </td>
                    <td>{p.sku}</td>
                    <td>
                      {categories.find((c) => c.id === p.category_id)?.name}
                    </td>
                    <td>{money(p.base_price)}</td>
                    <td>{p.sale_price === null ? "—" : money(p.sale_price)}</td>
                    <td>{count(p)}</td>
                    <td>{p.is_active ? "Active" : "Inactive"}</td>
                    <td>{p.is_featured ? "Yes" : "No"}</td>
                    <td>{date(p.created_at)}</td>
                    <td>{actions(p)}</td>
                  </tr>
                )}
              />
            )}
          </fieldset>
        </section>
      )}
    </div>
  );
}
