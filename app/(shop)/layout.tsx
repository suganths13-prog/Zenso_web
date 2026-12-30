import { Suspense } from "react";
import "@/styles/shop.css";
import "@/styles/customer.css";
import "@/styles/studio.css";
import { storefront, bag } from "@/lib/shop/read";
import { keywords } from "@/lib/shop/filter";
import Navbar from "@/components/customer/Navbar";
import { Shopping } from "@/components/customer/Shopping";
import { Wordmark } from "@/components/ui/Controls";
import Link from "next/link";
export const dynamic = "force-dynamic";
export default function Shop({ children }: { children: React.ReactNode }) {
  const catalog = storefront();
  const cart = bag().catch(() => null);
  const session = Promise.all([catalog, cart]).then(([{ products }, cart]) => ({
    wishes: cart?.wishes ?? [],
    customer: !!cart?.customer,
    active: products.map((p) => p.id),
  }));
  return (
    <Shopping session={session}>
      <Suspense
        fallback={
          <header className="shopbar z-nav">
            <Link href="/">
              <Wordmark />
            </Link>
            <Link href="/products">Shop</Link>
          </header>
        }
      >
        <Navigation />
      </Suspense>
      <main className="min-h-[68vh]">{children}</main>
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </Shopping>
  );
}
async function Navigation() {
  const [{ products, categories }, cart] = await Promise.all([
    storefront(),
    bag().catch(() => null),
  ]);
  const names = new Map(categories.map((c) => [c.id, c.name]));
  return (
    <>
      {" "}
      <Navbar
        count={cart?.items.reduce((a, i) => a + i.quantity, 0) ?? 0}
        groups={categories.map(({ name, slug }) => ({ name, slug }))}
        catalog={products.map((p) => ({
          name: p.name,
          slug: p.slug,
          text: keywords(p, names.get(p.category_id) ?? ""),
        }))}
      />
      {!cart && (
        <p role="alert">
          Your bag is temporarily unavailable. Refresh to retry.
        </p>
      )}
    </>
  );
}
async function Footer() {
  const { categories } = await storefront();
  const instagram = process.env.ZENSO_INSTAGRAM_URL,
    contact = process.env.ZENSO_CONTACT_EMAIL;
  return (
    <footer className="z-foot">
      <div>
        <Link href="/">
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
        <Link href="/collections">All categories</Link>
        {categories.slice(0, 4).map((c) => (
          <Link key={c.id} href={"/collections/" + c.slug}>
            {c.name}
          </Link>
        ))}
      </div>
      <div>
        <b>Customer care</b>
        <Link href="/account">My account</Link>
        <Link href="/orders">My orders</Link>
        <Link href="/wishlist">Wishlist</Link>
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
