import { Suspense } from "react";
import Rack from "@/components/customer/studio/Rack";
import { pieces } from "@/lib/shop/studio";
import Link from "next/link";
import Campaign from "@/components/customer/Campaign";
import Shortcuts from "@/components/customer/Shortcuts";
import Brands from "@/components/customer/Brands";
import { Heading, Gallery, Categories } from "@/components/customer/Edit";
import { Newsletter, Card } from "@/components/customer/Shopping";
import { selections, storefront } from "@/lib/shop/read";
import { onSale, available } from "@/lib/shop/filter";
import type { Item } from "@/lib/catalog/read";
export default function Home() {
  return (
    <div className="boutique flagship">
      <Campaign />
      <section className="departments">
        <Heading href="/collections">Shop by Category</Heading>
        <Shortcuts>
          <Suspense fallback={<div className="shelf-loading" />}>
            <Categories rail />
          </Suspense>
        </Shortcuts>
      </section>
      <Suspense
        fallback={
          <div className="shelf-loading" role="status">
            Loading menswear…
          </div>
        }
      >
        <Merchandise />
      </Suspense>
      <div id="newsletter">
        <Newsletter />
      </div>
    </div>
  );
}
function Shelf({
  title,
  edit,
  items,
  empty,
}: {
  title: string;
  edit: string;
  items: Item[] | null;
  empty: string;
}) {
  return (
    <section className={"shelf shelf-" + edit}>
      <Heading href={"/products?edit=" + edit}>{title}</Heading>
      {items?.length ? (
        <div className="z-grid">
          {items.slice(0, 4).map((p) => (
            <Card p={p} key={p.id} />
          ))}
        </div>
      ) : (
        <p className="shelf-note">
          {items === null
            ? "Sales rankings are temporarily unavailable."
            : empty}
        </p>
      )}
    </section>
  );
}
async function Merchandise() {
  const catalog = await storefront();
  if (catalog.offline)
    return (
      <p className="text-center p-4" role="alert">
        The catalogue is temporarily unavailable. Please reload.
      </p>
    );
  const { arrivals, best, trend } = await selections();
  const sale = catalog.products.filter((p) => onSale(p) && available(p).length);
  const combo = catalog.categories.find((c) => c.slug === "combo-collections");
  return (
    <>
      <Shelf
        title="New Arrivals"
        edit="new"
        items={arrivals}
        empty="No new arrivals today. Subscribe below for the next release."
      />
      <section className="editorial-grid">
        <Heading href="/lookbook" label="Lookbook">
          Featured Collections
        </Heading>
        <Gallery />
        {combo && (
          <Link
            className="combo-link"
            prefetch={false}
            href={"/collections/" + combo.slug}
          >
            {combo.name} ↗
          </Link>
        )}
      </section>
      <div id="studio">
        <Rack items={pieces(catalog)} />
      </div>
      <Shelf
        title="Trending Products"
        edit="trending"
        items={trend}
        empty="No recent sales to rank yet."
      />
      <Shelf
        title="Sale"
        edit="sale"
        items={sale}
        empty="There are no active offers right now."
      />
      <section>
        <Heading href="/brands">Shop by Brand</Heading>
        <Brands />
      </section>
      <Shelf
        title="Best Sellers"
        edit="best"
        items={best}
        empty="Best sellers will appear after the first paid orders are delivered."
      />
    </>
  );
}
