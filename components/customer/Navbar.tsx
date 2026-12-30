"use client";
import Link from "next/link";
import { Menu, Search, UserRound, ShoppingBag, X } from "lucide-react";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Wordmark } from "@/components/ui/Controls";
import { useDrawer } from "@/hooks/useDrawer";

export default function Navbar({
  catalog,
}: {
  catalog: { name: string; slug: string; group: string }[];
}) {
  const menu = useDrawer(),
    search = useDrawer(),
    path = usePathname();
  const [query, setQuery] = useState("");
  const results = catalog.filter((p) =>
    (p.name + " " + p.group).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const links = [
    ["/", "Home"],
    ["/collections", "Collections"],
    ["/products", "Products"],
    ["/orders", "My orders"],
  ].map(([href, label]) => (
    <Link
      onClick={menu.close}
      key={href}
      href={href}
      aria-current={path === href ? "page" : undefined}
    >
      {label}
    </Link>
  ));
  return (
    <header className="shopbar">
      <button className="md:hidden" aria-label="Open menu" onClick={menu.open}>
        <Menu />
      </button>
      <Link href="/">
        <Wordmark />
      </Link>
      <nav className="hidden md:flex">{links}</nav>
      <div className="flex items-center gap-4 md:gap-7">
        <button onClick={search.open} aria-label="Search">
          <Search />
        </button>
        <Link href="/account" aria-label="Account">
          <UserRound />
        </Link>
        <Link className="relative" aria-label="Bag, 0 items" href="/cart">
          <ShoppingBag />
          <b className="count">0</b>
        </Link>
      </div>
      <dialog ref={menu.ref}>
        <button onClick={menu.close} aria-label="Close">
          <X />
        </button>
        <nav className="grid mt-10">{links}</nav>
      </dialog>
      <dialog ref={search.ref} className="search">
        <button onClick={search.close} aria-label="Close">
          <X />
        </button>
        <label>
          Search products
          <input
            type="search"
            placeholder="Try knitwear"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        {results.map((p) => (
          <Link
            className="block py-3 border-b border-neutral-200"
            key={p.slug}
            onClick={search.close}
            href={"/products/" + p.slug}
          >
            {p.name}
          </Link>
        ))}
        {!results.length && "No matching styles."}
      </dialog>
    </header>
  );
}
