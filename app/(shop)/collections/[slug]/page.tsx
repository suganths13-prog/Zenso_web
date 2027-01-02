import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@/styles/rail.css";
import { notFound } from "next/navigation";
import { Listing } from "@/components/customer/Edit";
import CatalogUnavailable from "@/components/customer/CatalogUnavailable";
import Rail from "@/components/customer/rail/Rail";
import Editorial from "@/components/customer/rail/Editorial";
import {
  railFor,
  looks,
  taggedLook,
} from "@/components/customer/rail/collection";
import { storefront } from "@/lib/shop/read";
import { price, inDepartment, type Params } from "@/lib/shop/filter";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Params>;
}) {
  const { slug } = await params;
  const { products, categories, offline } = await storefront();
  if (offline)
    return (
      <CatalogUnavailable href={"/collections/" + encodeURIComponent(slug)} />
    );
  const category = categories.find((c) => c.is_active && c.slug === slug);
  if (!category) notFound();
  const items = products.filter(
    (p) =>
      inDepartment(
        slug,
        categories.find((c) => c.id === p.category_id)?.slug ?? "",
      ) && p.is_active,
  );
  const styles = railFor(items, slug);
  const matches = looks.map((_, i) => {
    const p = products.find((p) => p.is_active && taggedLook(p) === i);
    return p ? { slug: p.slug, name: p.name, price: price(p) } : null;
  });
  return (
    <div className="showroom">
      <Rail
        key={slug}
        styles={styles}
        category={category.name}
        hasGrid={!!items.length}
      />
      {items.length > 0 && (
        <div className="boutique" id="category-grid">
          <Listing slug={slug} params={await searchParams} />
        </div>
      )}
      <Editorial key={"looks-" + slug} styles={styles} matches={matches} />
    </div>
  );
}
