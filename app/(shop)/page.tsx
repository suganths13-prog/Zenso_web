import { Suspense } from "react";
import Rack from "@/components/customer/studio/Rack";
import { pieces } from "@/lib/shop/studio";
import Link from "next/link";
import Campaign from "@/components/customer/Campaign";
import Shortcuts from "@/components/customer/Shortcuts";
import { Heading, Gallery, Categories } from "@/components/customer/Edit";
import { Photo, Newsletter, Card } from "@/components/customer/Shopping";
import { selections, storefront } from "@/lib/shop/read";
export default function Home() {
  return (
    <div className="boutique flagship">
      <Campaign />
      <Shortcuts>
        <Suspense>
          <Categories rail />
        </Suspense>
      </Shortcuts>
      <Suspense>
        <Merchandise />
      </Suspense>
      <section className="editorial-grid">
        <Heading href="/lookbook" label="Explore lookbook">
          Shop by occasion
        </Heading>
        <Suspense>
          <Gallery />
        </Suspense>
      </section>
      <div id="studio">
        <Suspense
          fallback={
            <div className="min-h-72" role="status">
              Loading the rail…
            </div>
          }
        >
          <Studio />
        </Suspense>
      </div>
      <div id="newsletter">
        <Newsletter />
      </div>
    </div>
  );
}
async function Studio() {
  return <Rack items={pieces(await storefront())} />;
}
async function Merchandise() {
  const { categories, offline } = await storefront();
  if (offline)
    return (
      <p className="text-center p-4" role="alert">
        Collections are temporarily unavailable. Please reload.
      </p>
    );
  const combo = categories.find((c) => c.slug === "combo-collections");
  return (
    <>
      <Suspense>
        <Picks />
      </Suspense>
      {combo && (
        <Link
          prefetch={false}
          className="combo"
          href={"/collections/" + combo.slug}
        >
          <div className="frame">
            <Photo
              src={combo.image_url || "/pair.webp"}
              alt="Coordinated looks"
              sizes="60vw"
            />
          </div>
          <div>
            <small>ZENSO MENSWEAR</small>
            <h2>{combo.name}</h2>
            <p>
              {combo.description ||
                "Explore coordinated shirts, layers and trousers."}
            </p>
            <span>Shop the collection →</span>
          </div>
        </Link>
      )}
    </>
  );
}
async function Picks() {
  const { arrivals, best, label } = await selections();
  return (
    <>
      {[
        { title: "New arrivals", items: arrivals, edit: "new" },
        { title: label, items: best, edit: "best" },
      ].map(({ title, items, edit }) =>
        items.length ? (
          <section key={edit}>
            <Heading href={"/products?edit=" + edit} label="View all">
              {title}
            </Heading>
            <div className="z-grid">
              {items.slice(0, 4).map((p) => (
                <Card p={p} key={p.id} />
              ))}
            </div>
          </section>
        ) : null,
      )}
    </>
  );
}
