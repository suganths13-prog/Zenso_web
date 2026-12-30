import { readCatalog } from "@/lib/catalog/read";
export const dynamic = "force-dynamic";
import Navbar from "@/components/customer/Navbar";
import { Wordmark } from "@/components/ui/Controls";
import Link from "next/link";
export default async function Shop({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Navbar
        catalog={(await readCatalog()).products.map((p) => ({
          name: p.name,
          slug: p.slug,
          group: p.tags.join(" "),
        }))}
      />
      <main className="min-h-[72vh]">{children}</main>
      <footer>
        <Wordmark />
        <Link href="/collections">Collections</Link>
        <Link href="/products">All products</Link>
        <Link href="/account">Account</Link>
        <Link href="/orders">Orders</Link>
        <small>© 2026 ZENSO</small>
      </footer>
    </>
  );
}
