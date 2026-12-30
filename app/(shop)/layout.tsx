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
export default async function Shop({
  children,
}: {
  children: React.ReactNode;
}) {
  const [{ products, categories }, cart] = await Promise.all([
    storefront(),
    bag().catch(() => null),
  ]);
  const instagram = process.env.ZENSO_INSTAGRAM_URL,
    contact = process.env.ZENSO_CONTACT_EMAIL;
  return (
    <Shopping
      wishes={cart?.wishes ?? []}
      customer={!!cart?.customer}
      active={products.map((p) => p.id)}
    >
      <Navbar
        count={cart?.items.reduce((a, i) => a + i.quantity, 0) ?? 0}
        groups={categories.map(({ name, slug }) => ({ name, slug }))}
        catalog={products.map((p) => ({
          name: p.name,
          slug: p.slug,
          text: keywords(
            p,
            categories.find((c) => c.id === p.category_id)?.name ?? "",
          ),
        }))}
      />
      {!cart && (
        <p role="alert">
          Your bag is temporarily unavailable. Refresh to retry.
        </p>
      )}
      <main className="min-h-[68vh]">{children}</main>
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
          {instagram?.startsWith("https://") && (
            <a href={instagram}>Instagram</a>
          )}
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
              href={
                "/policies/" + ["privacy", "terms", "shipping", "returns"][i]
              }
            >
              {s}
            </Link>
          ))}
        </div>
      </footer>
    </Shopping>
  );
}
