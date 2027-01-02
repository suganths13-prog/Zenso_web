import FilterPanel from "@/components/customer/FilterPanel";
import { brandsOf, facets } from "@/lib/shop/filter";
import { Suspense } from "react";
import "@/styles/shop.css";
import "@/styles/customer.css";
import "@/styles/studio.css";
import { storefront, bag } from "@/lib/shop/read";
import "@/styles/retail.css";
import { Truck, PackageCheck, RefreshCw } from "lucide-react";
import Navbar from "@/components/customer/Navbar";
import { Shopping } from "@/components/customer/Shopping";
import { Wordmark } from "@/components/ui/Controls";
import Link from "next/link";
export const dynamic = "force-dynamic";
export default function Shop({ children }: { children: React.ReactNode }) {
  const catalog = storefront();
  const groups = catalog.then(({ categories }) =>
    categories.map(({ name, slug }) => ({ name, slug })),
  );
  const options = catalog.then(async ({ products, offline }) => {
    const variants = products.flatMap((p) =>
      p.variants.filter((v) => v.is_active),
    );
    const values = (key: "material" | "fit") =>
      [...new Set(products.flatMap((p) => facets(p[key])))].sort();
    return {
      offline,
      categories: await groups,
      brand: brandsOf(products),
      material: values("material"),
      fit: values("fit"),
      size: [...new Set(variants.map((v) => v.size))],
      colour: [...new Set(variants.map((v) => v.colour))].sort(),
    };
  });
  const cart = bag().catch(() => null);
  const session = Promise.all([catalog, cart]).then(([{ products }, cart]) => ({
    wishes: cart?.wishes ?? [],
    customer: !!cart?.customer,
    active: products.map((p) => p.id),
  }));
  return (
    <Shopping demo={!!process.env.ZENSO_DEMO_PORT} session={session}>
      {process.env.ZENSO_DEMO_PORT && (
        <p
          className="bg-black text-white text-center px-4 py-2 text-xs"
          role="note"
        >
          Demo store · Sample products, prices and rankings · Guest browsing
          only. Sign-in, subscriptions and checkout are disabled.
        </p>
      )}
      <Navbar
        groups={groups}
        filters={<FilterPanel options={options} />}
        summary={cart.then(
          (c) =>
            c && {
              customer: c.customer,
              count: c.items.reduce((a, i) => a + i.quantity, 0),
            },
        )}
      />
      <Suspense>
        <BagNotice />
      </Suspense>
      <main className="min-h-[68vh]">{children}</main>
      <nav className="service-row" aria-label="Customer service">
        <Link prefetch={false} href="/policies/shipping">
          <Truck /> Shipping information
        </Link>
        <Link prefetch={false} href="/policies/returns">
          <RefreshCw /> Returns &amp; cancellations
        </Link>
        <Link prefetch={false} href="/orders">
          <PackageCheck /> Track your order
        </Link>
      </nav>
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </Shopping>
  );
}
async function BagNotice() {
  return (await bag().catch(() => null)) ? null : (
    <p role="alert">Your bag is temporarily unavailable. Refresh to retry.</p>
  );
}
async function Footer() {
  const { categories } = await storefront();
  const instagram = process.env.ZENSO_INSTAGRAM_URL,
    contact = process.env.ZENSO_CONTACT_EMAIL;
  return (
    <footer className="z-foot">
      <div>
        <Link prefetch={false} href="/">
          <Wordmark />
        </Link>
        <p>
          Contemporary menswear from Somanur,
          <br />
          Coimbatore, Tamil Nadu.
        </p>
        <small>© 2026 ZENSO</small>
      </div>
      <div>
        <b>Shop</b>
        <Link prefetch={false} href="/collections">
          All categories
        </Link>
        {categories.slice(0, 4).map((c) => (
          <Link prefetch={false} key={c.id} href={"/collections/" + c.slug}>
            {c.name}
          </Link>
        ))}
      </div>
      <div>
        <b>Customer care</b>
        <Link prefetch={false} href="/account">
          My account
        </Link>
        <Link prefetch={false} href="/orders">
          My orders
        </Link>
        <Link prefetch={false} href="/wishlist">
          Wishlist
        </Link>
        {contact && <a href={"mailto:" + contact}>{contact}</a>}
        {instagram?.startsWith("https://") && <a href={instagram}>Instagram</a>}
      </div>
      <div>
        <b>Information</b>
        {[
          "Privacy Policy",
          "Terms and Conditions",
          "Shipping Policy",
          "Return Policy",
        ].map((s, i) => (
          <Link
            key={s}
            href={"/policies/" + ["privacy", "terms", "shipping", "returns"][i]}
          >
            {s}
          </Link>
        ))}
      </div>
    </footer>
  );
}
