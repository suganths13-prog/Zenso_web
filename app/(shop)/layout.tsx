import Navbar from "@/components/customer/Navbar";
import { Wordmark } from "@/components/ui/Controls";
import Link from "next/link";
export default function Shop({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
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
