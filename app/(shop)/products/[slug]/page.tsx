import { brandOf } from "@/lib/shop/filter";
import { storefront } from "@/lib/shop/read";
import { Buy, Card, HeartButton } from "@/components/customer/Shopping";
import CatalogUnavailable from "@/components/customer/CatalogUnavailable";
import { available } from "@/lib/shop/filter";
import ProductGallery from "@/components/customer/studio/ProductGallery";
import { notFound } from "next/navigation";
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { products, categories, offline } = await storefront();
  if (offline)
    return (
      <CatalogUnavailable href={"/products/" + encodeURIComponent(slug)} />
    );
  const p = products.find((item) => item.slug === slug);
  if (!p) notFound();
  const related = products
    .filter(
      (x) =>
        x.category_id === p.category_id && x.id !== p.id && available(x).length,
    )
    .slice(0, 4);
  return (
    <>
      <section className="edit grid md:grid-cols-2 gap-10 product-detail">
        <ProductGallery
          key={p.id}
          p={{ name: p.name, images: p.images, model: p.model }}
        />
        <div>
          <small>
            {categories.find((c) => c.id === p.category_id)?.name}{" "}
            {p.new_arrival ? " · New arrival" : ""}
          </small>
          <span className="maker">{brandOf(p)}</span>
          <h1>{p.name}</h1>

          <p>{p.short_description}</p>
          <div className="save-style">
            <HeartButton p={p} /> Wishlist
          </div>
          <Buy p={p} />
          <details open>
            <summary>Product information</summary>
            <p className="my-8 whitespace-pre-line">{p.description}</p>
            {Object.entries({
              Material: p.material,
              Fit: p.fit,
              Fabric: p.fabric,
              Care: p.care,
            }).map(
              ([label, value]) =>
                value && (
                  <div key={label} className="line">
                    <b>{label}</b>
                    {value}
                  </div>
                ),
            )}
          </details>
          <details>
            <summary>Delivery information</summary>
            <p>
              Delivery charges are shown at checkout. Estimated dates are not
              published yet. You can save a delivery address in your account.
            </p>
          </details>
        </div>
      </section>
      {related.length > 0 && (
        <div className="boutique">
          <section>
            <h2 className="mb-6">You may also like</h2>
            <div className="z-grid">
              {related.map((x) => (
                <Card key={x.id} p={x} />
              ))}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
