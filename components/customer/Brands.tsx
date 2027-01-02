import Link from "next/link";
import { brandsOf } from "@/lib/shop/filter";
import { storefront } from "@/lib/shop/read";
import { ArrowUpRight } from "lucide-react";
export default async function Brands() {
  const { products, offline } = await storefront();
  if (offline) return <p role="alert">Brands are temporarily unavailable.</p>;
  const names = brandsOf(products);
  return names.length ? (
    <div className="brand-shelf">
      {names.map((name) => (
        <Link
          key={name}
          prefetch={false}
          href={"/products?brand=" + encodeURIComponent(name)}
        >
          <span>{name}</span>
          <ArrowUpRight size={18} />
        </Link>
      ))}
    </div>
  ) : (
    <p className="shelf-note">Brands will appear here as styles are added.</p>
  );
}
