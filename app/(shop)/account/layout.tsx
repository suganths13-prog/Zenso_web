import Link from "next/link";
import { logout } from "@/lib/auth/actions";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="my-zone">
      <nav aria-label="My account">
        {[
          ["", "Overview"],
          ["/profile", "Profile"],
          ["/addresses", "Addresses"],
          ["/orders", "Orders"],
          ["/wishlist", "Wishlist"],
        ].map(([path, label]) => (
          <Link key={path} href={"/account" + path}>
            {label}
          </Link>
        ))}
        <form action={logout.bind(null, "customer")}>
          <button>Log out</button>
        </form>
      </nav>
      <div>{children}</div>
    </div>
  );
}
