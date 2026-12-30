import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { readCatalog } from "@/lib/catalog/read";
import { Picture, Price } from "@/components/catalog/Shared";
export default async function Edit({
  mode = "home",
  slug,
}: {
  mode?: "home" | "collections" | "products";
  slug?: string;
}) {
  const { products, categories } = await readCatalog();
  const home = mode === "home",
    listing = mode === "products",
    Heading = home ? "h2" : "h1";
  const cat = categories.find((c) => c.slug === slug);
  const rows = products.filter((p) => !slug || p.category_id === cat?.id);
  return (
    <section className="edit">
      <div className="flex justify-between items-center mb-7">
        <Heading>
          {home
            ? "Shop by category"
            : listing
              ? (cat?.name ?? "Products")
              : "Collections"}
        </Heading>
        {(!listing || slug) && (
          <Link
            className="flex items-center gap-2 text-sm font-semibold"
            href={home ? "/collections" : "/products"}
          >
            View all <ArrowRight size={17} />
          </Link>
        )}
      </div>
      {cat?.description && <p className="mb-6">{cat.description}</p>}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-8">
        {listing
          ? rows.map((p) => (
              <Link href={"/products/" + p.slug} key={p.id}>
                <div className="photo">
                  <Picture src={p.images[0]?.image_url} alt={p.name} />
                </div>
                <h3 className="mt-3 font-semibold">{p.name}</h3>
                <Price p={p} />
                <small>
                  {p.variants.some((v) => v.stock_quantity > 0)
                    ? "In stock"
                    : "Out of stock"}
                </small>
              </Link>
            ))
          : (home ? categories.slice(0, 4) : categories).map((c) => (
              <Link href={"/products?category=" + c.slug} key={c.id}>
                <div className="photo">
                  <Picture
                    src={
                      c.image_url ||
                      products.find((p) => p.category_id === c.id)?.images[0]
                        ?.image_url
                    }
                    alt={c.name}
                  />
                </div>
                <div className="flex justify-between items-center mt-3 font-semibold">
                  {c.name}
                  <ArrowUpRight size={18} />
                </div>
              </Link>
            ))}
      </div>
      {(listing ? !rows.length : !categories.length) && (
        <p>New styles are coming soon.</p>
      )}
    </section>
  );
}
