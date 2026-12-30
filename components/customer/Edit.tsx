import { catalog } from "@/services/demo";
import Link from "next/link";
import { ArrowUpRight, ArrowRight } from "lucide-react";
export default function Edit({
  mode = "home",
}: {
  mode?: "home" | "collections" | "products";
}) {
  const home = mode === "home",
    products = mode === "products",
    Heading = home ? "h2" : "h1";
  return (
    <section className="edit">
      <div className="flex justify-between items-center mb-7">
        <Heading>
          {home
            ? "Shop by category"
            : products
              ? "New arrivals"
              : "Collections"}
        </Heading>
        {!products && (
          <Link
            className="flex items-center gap-2 text-sm font-semibold"
            href={home ? "/collections" : "/products"}
          >
            View all <ArrowRight size={17} />
          </Link>
        )}
      </div>
      {products && (
        <p className="mb-6">Collection preview · Demo products and prices</p>
      )}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-8">
        {catalog.map((p) => {
          const tile = (
            <>
              <div className="photo">
                <img src={"/" + p.image + ".webp"} alt={p.name} />
              </div>
              <div className="flex justify-between items-center mt-3 font-semibold">
                {products ? p.name : p.group}
                {!products && <ArrowUpRight size={18} />}
              </div>
              {products && p.price}
            </>
          );
          return products ? (
            <article id={p.group} key={p.name}>
              {tile}
            </article>
          ) : (
            <Link key={p.name} href={"/products#" + p.group}>
              {tile}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
