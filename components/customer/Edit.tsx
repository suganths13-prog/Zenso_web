import { looks, tagged } from "@/lib/shop/studio";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import { notFound } from "next/navigation";
import { storefront, selections } from "@/lib/shop/read";
import { filter, field, type Params } from "@/lib/shop/filter";
import { Card, Photo, NearFrame } from "./Shopping";

const tiles = [
  "shirts",
  "t-shirts",
  "oversized-t-shirts",
  "polo-t-shirts",
  "jeans",
  "formal-pants",
  "cotton-pants",
  "cargos",
  "hoodies",
  "jackets",
  "shorts",
  "combo-collections",
];
export function Heading({
  children,
  href,
  label = "View all",
}: {
  children: React.ReactNode;
  href: string;
  label?: string;
}) {
  return (
    <div className="z-heading">
      <h2>{children}</h2>
      <Link href={href}>
        {label}
        <ArrowRight size={17} />
      </Link>
    </div>
  );
}
export async function Categories({ rail = false }: { rail?: boolean }) {
  const { products, categories, offline } = await storefront();
  if (offline)
    return (
      <p role="alert">
        Collections are temporarily unavailable. Please reload in a moment.
      </p>
    );
  return (
    <div className={rail ? "z-rail" : "z-grid"}>
      {categories.map((c) => {
        const index = tiles.indexOf(c.slug);
        return (
          <Link
            prefetch={false}
            key={c.id}
            className="tile"
            href={"/collections/" + c.slug}
          >
            <div className="frame">
              <Photo
                src={c.image_url}
                alt={c.name}
                fallback={
                  index < 0 ? (
                    <span className="no-photo">ZENSO</span>
                  ) : (
                    <div
                      className="sprite"
                      style={{
                        transformOrigin:
                          ((index % 4) + 0.5) * 25 +
                          "% " +
                          ((Math.floor(index / 4) + 0.5) * 100) / 3 +
                          "%",
                        left: -(index % 4) * 100 + "%",
                        top: -Math.floor(index / 4) * 100 + "%",
                      }}
                    >
                      <Image
                        fill
                        sizes="(max-width:700px) 170vw, 100vw"
                        unoptimized
                        src={rail ? "/departments.webp" : "/edits.webp"}
                        alt=""
                      />
                    </div>
                  )
                }
              />
            </div>
            <div>
              {c.name}
              <ArrowUpRight size={17} />
            </div>
            {!rail && (
              <small>
                {products.filter((p) => p.category_id === c.id).length} styles
              </small>
            )}
          </Link>
        );
      })}
      {!categories.length && <p>No active collections yet.</p>}
    </div>
  );
}
export async function Gallery({ editorial = false }: { editorial?: boolean }) {
  const { categories, products } = await storefront();
  return (
    <div className={editorial ? "look-spread" : "looks"}>
      {looks.map(([label, slug, src, key], i) => {
        const styles = tagged(products, key);
        const href =
          styles.length === 1
            ? "/products/" + styles[0].slug
            : styles.length
              ? "/products?q=" + encodeURIComponent("look:" + key)
              : categories.some((c) => c.slug === slug)
                ? "/collections/" + slug
                : "/collections";
        return (
          <Link prefetch={false} key={key} href={href}>
            <NearFrame>
              <Image
                fill
                unoptimized
                src={src}
                alt={label}
                sizes={
                  editorial
                    ? "(max-width:700px) 100vw, 46vw"
                    : "(max-width:700px) 50vw,25vw"
                }
                style={{
                  objectPosition:
                    i === 0 ? "left" : i === 2 ? "right" : "center",
                }}
              />
            </NearFrame>
            <div className="look-caption">
              <strong>{label}</strong>
              <span>
                {styles.length ? "Shop the Look" : "Shop collection"} ↗
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
export async function Listing({
  slug,
  params,
}: {
  slug?: string;
  params: Params;
}) {
  const catalog = await storefront();
  if (catalog.offline)
    return (
      <p role="alert">The catalogue is unavailable. Reload to try again.</p>
    );
  const { categories, products } = catalog;
  const category = categories.find((c) => c.slug === slug);
  if (slug && !category) notFound();
  const edit = field(params, "edit"),
    best = edit === "best",
    fresh = edit === "new";
  const picks = best || fresh ? await selections() : null;
  const pool = picks ? (fresh ? picks.arrivals : picks.best) : products;
  const get = (key: string) => field(params, key);
  const rows = filter(
    { ...catalog, products: pool },
    {
      ...params,
      category: slug || get("category"),
      sort: get("sort") || (best ? "rank" : "featured"),
    },
  );
  const variants = pool.flatMap((p) => p.variants);
  const select = (
    name: string,
    label: string,
    values: string[][],
    value = get(name),
  ) => (
    <label key={name}>
      {label}
      <select name={name} defaultValue={value}>
        {values.map(([v, l]) => (
          <option value={v} key={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <section className="listing">
      <h1>
        {category?.name ??
          (fresh ? "New Arrivals" : best ? picks?.label : "Shop all")}
      </h1>
      {category?.description && <p>{category.description}</p>}
      <form action="/products" key={JSON.stringify(params)}>
        {edit && <input type="hidden" name="edit" value={edit} />}
        <label>
          Search
          <input
            type="search"
            name="q"
            defaultValue={get("q")}
            placeholder="Name or SKU"
          />
        </label>
        {select(
          "category",
          "Category",
          [["", "All categories"], ...categories.map((c) => [c.slug, c.name])],
          slug || get("category"),
        )}
        {["min", "max"].map((n) => (
          <label key={n}>
            {n === "min" ? "Min" : "Max"} ₹
            <input
              name={n}
              type="number"
              min="0"
              step=".01"
              defaultValue={get(n)}
            />
          </label>
        ))}
        {(["size", "colour"] as const).map((n) =>
          select(n, n === "size" ? "Size" : "Colour", [
            ["", "All"],
            ...[...new Set(variants.map((v) => v[n]))].map((v) => [v, v]),
          ]),
        )}
        {select("stock", "Availability", [
          ["", "All"],
          ["in", "In stock"],
          ["out", "Out of stock"],
        ])}
        {select("sort", "Sort by", [
          ...(best ? [["rank", "Collection order"]] : []),
          ["featured", "Featured"],
          ["new", "Newest"],
          ["low", "Price ↑"],
          ["high", "Price ↓"],
        ])}
        <button className="action">Apply filters</button>
        <Link href="/products" className="underline">
          Clear
        </Link>
      </form>
      <p className="my-5">
        {rows.length} {rows.length === 1 ? "product" : "products"}
        {get("q") && " for “" + get("q") + "”"}
      </p>
      {rows.length ? (
        <div className="z-grid">
          {rows.map((p) => (
            <Card p={p} key={p.id} />
          ))}
        </div>
      ) : (
        <p>
          {pool.length || get("q")
            ? "No matching styles. Try another search or clear your filters."
            : "No styles available in this collection yet."}{" "}
          <Link href="/lookbook" className="underline">
            Explore lookbook
          </Link>
        </p>
      )}
    </section>
  );
}
