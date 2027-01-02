"use client";
import Link from "next/link";
import {
  Menu,
  Search,
  UserRound,
  ShoppingBag,
  X,
  ChevronDown,
  MapPin,
  Package,
  Heart,
  Truck,
  ArrowUpRight,
} from "lucide-react";
import { use, useState, useEffect, Suspense } from "react";
import { usePathname } from "next/navigation";
import { Wordmark } from "@/components/ui/Controls";
import { useDrawer } from "@/hooks/useDrawer";
import { matches, clothing } from "@/lib/shop/filter";
import { WishLink } from "./Shopping";
type Entry = { slug: string; name: string };
type Groups = Promise<Entry[]>;
const navigation = [
  ["/", "Home"],
  ["/products?edit=new", "New In"],
  ["/products", "Clothing"],
  ["/collections", "Collections"],
  ["/products?edit=sale", "Sale"],
  ["/brands", "Brands"],
];
export function Crest() {
  return (
    <svg
      className="crest"
      aria-hidden="true"
      viewBox="0 0 42 46"
      fill="none"
      stroke="currentColor"
    >
      <path d="M21 2 38 8v15q0 12-17 21Q4 35 4 23V8Z" strokeWidth="2" />
      <path
        d="M21 5 35 10v13q0 10-14 17Q7 33 7 23V10Z"
        style={{ strokeWidth: 0.8 }}
      />
      <path
        d="M13 14h17L16 30h10l3-4-1 6H11l14-16h-9l-4 4Z"
        stroke="none"
        fill="currentColor"
      />
    </svg>
  );
}
function Categories({
  groups,
  close,
  q = "",
}: {
  groups: Groups;
  close: () => void;
  q?: string;
}) {
  const all = use(groups);
  const list = q
    ? all.filter((c) =>
        matches(c.name + " " + (clothing([c])[0]?.name ?? ""), q),
      )
    : clothing(all);
  return (
    <>
      {list.map((c) => (
        <Link
          prefetch={false}
          onClick={close}
          key={c.slug}
          href={"/collections/" + c.slug}
        >
          {c.name}
        </Link>
      ))}
    </>
  );
}
function Account({
  summary,
}: {
  summary: Promise<{ customer: boolean; count: number } | null>;
}) {
  const cart = use(summary);
  return (
    <>
      <Link
        prefetch={false}
        href="/account"
        aria-label={cart?.customer ? "My account" : "Log in"}
      >
        <UserRound />
        <span>{cart?.customer ? "My account" : "Log in"}</span>
      </Link>
      <Suspense
        fallback={
          <Link href="/wishlist" aria-label="Wishlist">
            <Heart />
          </Link>
        }
      >
        <WishLink />
      </Suspense>
      <Link
        prefetch={false}
        href="/cart"
        className="relative"
        aria-label={"Bag, " + (cart?.count ?? 0) + " items"}
      >
        <ShoppingBag />
        {!!cart?.count && <b className="count">{cart.count}</b>}
      </Link>
    </>
  );
}
export default function Navbar({
  groups,
  filters,
  summary,
}: {
  groups: Groups;
  filters: React.ReactNode;
  summary: Promise<{ customer: boolean; count: number } | null>;
}) {
  const menu = useDrawer(),
    search = useDrawer(),
    path = usePathname();
  const [query, set] = useState(""),
    [results, show] = useState<Entry[]>([]),
    [status, tell] = useState("");
  const [drop, open] = useState(false);
  useEffect(() => open(false), [path]);
  useEffect(() => {
    const q = query.trim();
    show([]);
    tell("");
    if (q.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const r = await fetch("/api/search?q=" + encodeURIComponent(q), {
          signal: controller.signal,
        });
        if (!r.ok) throw Error();
        const data: Entry[] = await r.json();
        if (!controller.signal.aborted) {
          show(data);
          tell(data.length ? "" : "No matching products.");
        }
      } catch {
        if (!controller.signal.aborted)
          tell("Suggestions unavailable. Try the full search.");
      }
    }, 240);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);
  const rail = /^\/collections\/[^/]+$/.test(path);
  function start() {
    set("");
    search.open();
    search.ref.current?.querySelector("input")?.focus();
  }
  return (
    <>
      <div className="retail-notice">
        <Link href="/collections" prefetch={false}>
          Discover the ZENSO menswear collection <u>Shop now</u>
        </Link>
      </div>
      <div
        className="shopbar retail-head"
        onKeyDown={(e) => {
          if (e.key === "Escape") open(false);
        }}
      >
        <div className="utility">
          <div className="retail-inner">
            <Link href="/account/addresses" prefetch={false}>
              <MapPin />
              Delivery location <u>My addresses</u>
            </Link>
            <div className="utility-right">
              <Link href="/orders" prefetch={false}>
                <Package />
                Track order
              </Link>
              <Link href="/policies/shipping">
                <Truck />
                Shipping
              </Link>
              <Suspense
                fallback={
                  <>
                    <Link href="/account">
                      <UserRound />
                      Log in
                    </Link>
                    <Link href="/wishlist" aria-label="Wishlist">
                      <Heart />
                    </Link>
                    <Link href="/cart" aria-label="Bag">
                      <ShoppingBag />
                    </Link>
                  </>
                }
              >
                <Account summary={summary} />
              </Suspense>
            </div>
          </div>
        </div>
        <header className="retail-inner primary">
          <button className="hamb" aria-label="Open menu" onClick={menu.open}>
            <Menu />
          </button>
          <Link className="brand" href="/" prefetch={false}>
            <Crest />
            <Wordmark />
          </Link>
          <nav aria-label="Shop">
            {navigation.map(([href, label]) =>
              label === "Clothing" ? (
                <div
                  key={label}
                  className="product-group"
                  onKeyDown={(e) => {
                    if (e.key === "Escape") open(false);
                  }}
                  onMouseEnter={() => open(true)}
                  onMouseLeave={() => open(false)}
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget)) open(false);
                  }}
                >
                  <Link
                    href={href}
                    prefetch={false}
                    onFocus={() => open(true)}
                    onClick={() => open(false)}
                    aria-expanded={drop}
                  >
                    Clothing <ChevronDown size={13} />
                  </Link>
                  {drop && (
                    <div className="mega">
                      <div>
                        <strong>Shop by category</strong>
                        <div className="mega-links">
                          <Suspense
                            fallback={<span>Loading collections…</span>}
                          >
                            <Categories
                              groups={groups}
                              close={() => open(false)}
                            />
                          </Suspense>
                        </div>
                      </div>
                      <div>
                        <strong>Explore</strong>
                        {navigation
                          .filter(([h]) => h !== href)
                          .map(([h, l]) => (
                            <Link
                              prefetch={false}
                              href={h}
                              key={h}
                              onClick={() => open(false)}
                            >
                              {l}
                            </Link>
                          ))}
                        <Link href="/products" onClick={() => open(false)}>
                          View all products ↗
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  key={href}
                  href={href}
                  prefetch={false}
                  className={label === "Sale" ? "sale-nav" : undefined}
                >
                  {label}
                </Link>
              ),
            )}
          </nav>
          <div className="shop-tools">
            <button className="find" aria-label="Search" onClick={start}>
              <Search />
              <span>Search</span>
            </button>
            {filters}
          </div>
          <Link
            className="rail-jump"
            href={rail ? "#the-rail" : "/#studio"}
            prefetch={false}
          >
            The clothing rail <ArrowUpRight size={16} />
          </Link>
        </header>
        <dialog ref={menu.ref}>
          <button onClick={menu.close} aria-label="Close menu">
            <X />
          </button>
          <nav className="drawer-nav">
            <Link
              href={rail ? "#the-rail" : "/#studio"}
              prefetch={false}
              onClick={menu.close}
            >
              The clothing rail
            </Link>
            {navigation.map(([href, name]) => (
              <Link
                prefetch={false}
                href={href}
                key={name}
                onClick={menu.close}
              >
                {name}
              </Link>
            ))}
            <Link href="/lookbook" onClick={menu.close}>
              Lookbook
            </Link>
            <Link href="/orders" onClick={menu.close}>
              Track order
            </Link>
            <Link href="/account/addresses" onClick={menu.close}>
              My addresses
            </Link>
            {rail && (
              <>
                <a href="#outfits" onClick={menu.close}>
                  The looks
                </a>
                <a href="#our-story" onClick={menu.close}>
                  Our story
                </a>
              </>
            )}
          </nav>
          <strong>Clothing</strong>
          <div className="category-links">
            <Suspense>
              <Categories groups={groups} close={menu.close} />
            </Suspense>
          </div>
        </dialog>
        <dialog className="search" ref={search.ref} onClose={() => set("")}>
          <button onClick={search.close} aria-label="Close search">
            <X />
          </button>
          <form action="/products" className="z-search">
            <label>
              Search products
              <input
                type="search"
                name="q"
                maxLength={150}
                value={query}
                onChange={(e) => set(e.target.value)}
                placeholder="Product, brand or category"
              />
            </label>
            <button className="action">View results</button>
          </form>
          <strong>Clothing</strong>
          <div className="category-links">
            <Suspense>
              <Categories groups={groups} q={query} close={search.close} />
            </Suspense>
          </div>
          {results.map((r) => (
            <Link
              prefetch={false}
              href={"/products/" + r.slug}
              key={r.slug}
              className="block py-2"
              onClick={search.close}
            >
              {r.name}
            </Link>
          ))}
          <p role="status">{status}</p>
        </dialog>
      </div>
    </>
  );
}
