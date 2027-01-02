"use client";
import { Suspense, use, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useDrawer } from "@/hooks/useDrawer";

type Options = Promise<{
  offline: boolean;
  categories: { slug: string; name: string }[];
  brand: string[];
  material: string[];
  fit: string[];
  size: string[];
  colour: string[];
}>;

export default function FilterPanel({ options }: { options: Options }) {
  const drawer = useDrawer();
  const [mounted, setMounted] = useState(false);
  return (
    <>
      <button
        className="show-filters"
        aria-label="Filter"
        aria-haspopup="dialog"
        onClick={() => {
          setMounted(true);
          drawer.open();
        }}
      >
        <SlidersHorizontal size={19} />
        <span>Filter</span>
      </button>
      <dialog
        ref={drawer.ref}
        className="filter-drawer"
        aria-labelledby="filter-title"
        onClose={() => setMounted(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) drawer.close();
        }}
      >
        <div className="drawer-body">
          <div className="filter-title">
            <h2 id="filter-title">Filter &amp; sort</h2>
            <button
              type="button"
              aria-label="Close filters"
              onClick={drawer.close}
            >
              <X size={22} />
            </button>
          </div>
          {mounted && (
            <Suspense fallback={<p role="status">Loading options…</p>}>
              <OptionsForm options={options} />
            </Suspense>
          )}
        </div>
      </dialog>
    </>
  );
}
function OptionsForm({ options }: { options: Options }) {
  const data = use(options);
  const path = usePathname(),
    params = useSearchParams();
  const get = (name: string) => params.get(name) ?? "";
  const edit = path === "/products" ? get("edit") : "";
  const category = path.startsWith("/collections/")
    ? path.split("/")[2]
    : get("category");
  const ranked = edit === "best" || edit === "trending";
  const sort =
    get("sort") || (edit === "new" ? "new" : ranked ? "rank" : "featured");
  const clear = edit
    ? "/products?edit=" + encodeURIComponent(edit)
    : "/products";
  return (
    <form action="/products" className="filter-options">
      {edit && <input type="hidden" name="edit" value={edit} />}
      {data.offline && (
        <p role="alert">Catalogue options are temporarily unavailable.</p>
      )}
      <label>
        Search
        <input
          type="search"
          name="q"
          defaultValue={get("q")}
          placeholder="Product, brand or category"
          maxLength={150}
        />
      </label>
      <label>
        Category
        <select name="category" defaultValue={category}>
          <option value="">All categories</option>
          {data.categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      {(["brand", "material", "fit", "size", "colour"] as const).map((k) => (
        <label key={k}>
          {k[0].toUpperCase() + k.slice(1)}
          <select name={k} defaultValue={get(k)}>
            <option value="">All</option>
            {data[k].map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </label>
      ))}
      {["min", "max"].map((n) => (
        <label key={n}>
          {n === "min" ? "Min" : "Max"} ₹
          <input
            type="number"
            name={n}
            min="0"
            step=".01"
            defaultValue={get(n)}
          />
        </label>
      ))}
      <label>
        Availability
        <select name="stock" defaultValue={get("stock")}>
          <option value="">All</option>
          <option value="in">In stock</option>
          <option value="out">Out of stock</option>
        </select>
      </label>
      <label>
        Sort by
        <select name="sort" defaultValue={sort}>
          {ranked && <option value="rank">Collection order</option>}
          <option value="featured">Featured</option>
          <option value="new">Newest</option>
          <option value="low">Price ↑</option>
          <option value="high">Price ↓</option>
        </select>
      </label>
      <div className="filter-actions">
        <a href={clear}>Clear All Filters</a>
        <button className="action">Apply filters</button>
      </div>
    </form>
  );
}
