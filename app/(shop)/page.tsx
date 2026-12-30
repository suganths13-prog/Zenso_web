import { Suspense } from "react";
import Rack from "@/components/customer/studio/Rack";
import { pieces } from "@/lib/shop/studio";
import Link from "next/link";
import Campaign from "@/components/customer/Campaign";
import { Heading, Gallery, Categories } from "@/components/customer/Edit";
import { Photo, Newsletter, Card } from "@/components/customer/Shopping";
import { selections, storefront } from "@/lib/shop/read";
export default function Home() {
  return (
    <div className="boutique">
      <Campaign />
      <Suspense
        fallback={
          <div
            className="h-64"
            aria-label="Loading collections"
            role="status"
          />
        }
      >
        <Collections />
      </Suspense>
    </div>
  );
}
async function Collections() {
  const catalog = await storefront();
  const { categories, offline } = catalog;
  const { arrivals, best, label } = await selections();
  const combo = categories.find((c) => c.slug === "combo-collections");
  return (
    <>
      <section>
        <Heading href="/collections" label="View all categories">
          Shop by Category
        </Heading>
        <Categories rail />
      </section>
      <Rack items={pieces(catalog)} />
      {!offline && (
        <section>
          <Heading href="/products?edit=new">New Arrivals</Heading>
          {arrivals.length ? (
            <div className="z-grid">
              {arrivals.slice(0, 4).map((p) => (
                <Card p={p} key={p.id} />
              ))}
            </div>
          ) : (
            <p>
              New styles are on the way.{" "}
              <a className="underline" href="#newsletter">
                Get launch updates
              </a>
            </p>
          )}
        </section>
      )}
      {combo && (
        <Link className="combo" href={"/collections/" + combo.slug}>
          <div className="frame">
            <Photo
              src={combo.image_url || "/pair.webp"}
              alt="Coordinated looks"
              sizes="60vw"
            />
          </div>
          <div>
            <small>THE ZENSO EDIT</small>
            <h2>{combo.name}</h2>
            <p>
              {combo.description ||
                "Explore coordinated looks and collection offers."}
            </p>
            <span>Explore collection →</span>
          </div>
        </Link>
      )}
      {!!best.length && (
        <section>
          <Heading href="/products?edit=best">{label}</Heading>
          <div className="z-grid">
            {best.slice(0, 4).map((p) => (
              <Card key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}
      <section>
        <Heading href="/lookbook" label="Explore lookbook">
          The Lookbook
        </Heading>
        <Gallery />
      </section>
      <div id="newsletter">
        <Newsletter />
      </div>
    </>
  );
}
