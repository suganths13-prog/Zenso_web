"use client";
import Link from "next/link";
import {
  Menu,
  Search,
  UserRound,
  ShoppingBag,
  X,
  ChevronDown,
} from "lucide-react";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Wordmark } from "@/components/ui/Controls";
import { useDrawer } from "@/hooks/useDrawer";
import { matches } from "@/lib/shop/filter";
import { WishLink } from "./Shopping";
type Entry = { slug: string; name: string };
export default function Navbar({
  catalog,
  groups,
  count,
}: {
  catalog: (Entry & { text: string })[];
  groups: Entry[];
  count: number;
}) {
  const menu = useDrawer(),
    search = useDrawer(),
    path = usePathname();
  const [query, set] = useState("");
  const results = catalog.filter((p) => matches(p.text, query)).slice(0, 6);
  const rail = /^\/collections\/[^/]+$/.test(path);
  const links = rail
    ? [
        ["#the-rail", "The Rail"],
        ["/collections", "Collections"],
        ["/products", "Shop"],
        ["#outfits", "Lookbook"],
        ["#our-story", "Our Story"],
      ]
    : [
        ["/", "Home"],
        ["/products", "Shop"],
        ["/collections", "Categories"],
        ["/products?edit=new", "New Arrivals"],
        ["/products?edit=best", "Best Sellers"],
        ["/lookbook", "Lookbook"],
      ];
  const categories = groups.map((c) => (
    <Link key={c.slug} onClick={menu.close} href={"/collections/" + c.slug}>
      {c.name}
    </Link>
  ));
  const nav = links.map(([href, title]) => (
    <Link
      key={href}
      href={href}
      onClick={menu.close}
      aria-current={path === href ? "page" : undefined}
    >
      {title}
    </Link>
  ));
  return (
    <header className="shopbar z-nav">
      <button className="hamb" onClick={menu.open} aria-label="Open menu">
        <Menu />
      </button>
      <Link href="/">
        <Wordmark />
      </Link>
      <nav className="wide-nav">
        {rail ? nav : nav.slice(0, 2)}
        {!rail && (
          <div className="drop">
            <Link href="/collections">
              Categories <ChevronDown size={14} />
            </Link>
            {groups.length > 0 && <div>{categories}</div>}
          </div>
        )}
        {!rail && nav.slice(3)}
      </nav>
      <div className="z-icons">
        <button onClick={search.open} aria-label="Search">
          <Search />
        </button>
        <Link href="/account" aria-label="Account">
          <UserRound />
        </Link>
        <WishLink />
        <Link
          className="relative"
          href="/cart"
          aria-label={"Bag, " + count + " items"}
        >
          <ShoppingBag />
          <b className="count">{count}</b>
        </Link>
      </div>
      <dialog ref={menu.ref}>
        <button onClick={menu.close} aria-label="Close">
          <X />
        </button>
        <nav className="grid my-6">
          {nav}
          <Link href="/orders">My orders</Link>
        </nav>
        <div className="grid gap-3 text-sm">{categories}</div>
      </dialog>
      <dialog className="search" ref={search.ref}>
        <button onClick={search.close} aria-label="Close">
          <X />
        </button>
        <form action="/products" onSubmit={search.close} className="z-search">
          <label>
            Search products
            <input
              name="q"
              type="search"
              placeholder="Name, category or SKU"
              value={query}
              maxLength={150}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <button className="action">View results</button>
        </form>
        {groups
          .filter((c) => matches(c.name, query))
          .slice(0, 4)
          .map((c) => (
            <Link
              className="block py-2 text-cherry"
              key={c.slug}
              onClick={search.close}
              href={"/collections/" + c.slug}
            >
              {c.name}
            </Link>
          ))}
        {results.map((p) => (
          <Link
            key={p.slug}
            href={"/products/" + p.slug}
            className="block py-2"
            onClick={search.close}
          >
            {p.name}
          </Link>
        ))}
        {!results.length && <p>No matching products.</p>}
      </dialog>
    </header>
  );
}
