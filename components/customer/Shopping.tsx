"use client";
import {
  createContext,
  useState,
  useContext,
  useEffect,
  useTransition,
  useActionState,
} from "react";
import { Heart, X, ShoppingBag } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { Item } from "@/lib/catalog/read";
import { available, price } from "@/lib/shop/filter";
import { money } from "@/lib/catalog/schema";
import { changeBag, subscribe } from "@/lib/shop/actions";
import { useDrawer } from "@/hooks/useDrawer";

const Shop = createContext({
  ids: [] as string[],
  customer: false,
  toggle: (_id: string) => {},
});
export function Shopping({
  customer,
  children,
  active,
}: {
  customer: boolean;
  children: React.ReactNode;
  active: string[];
}) {
  const [ids, set] = useState<string[]>([]);
  const [warning, warn] = useState("");
  const key = "zenso:wishlist";
  useEffect(() => {
    function load() {
      try {
        const data = JSON.parse(localStorage.getItem(key) ?? "[]");
        if (Array.isArray(data)) set(data);
      } catch {
        warn("Wishlist storage unavailable on this device.");
      }
    }
    load();
    window.addEventListener("storage", load);
    return () => window.removeEventListener("storage", load);
  }, []);
  function toggle(id: string) {
    const next = ids.includes(id) ? ids.filter((v) => v !== id) : [...ids, id];
    set(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      warn("Saved for this visit only.");
    }
  }
  return (
    <Shop.Provider
      value={{ customer, ids: ids.filter((i) => active.includes(i)), toggle }}
    >
      {warning && <p role="alert">{warning}</p>}
      {children}
    </Shop.Provider>
  );
}
export function WishLink() {
  const count = useContext(Shop).ids.length;
  return (
    <Link
      href="/wishlist"
      aria-label={"Wishlist, " + count + " items"}
      className="relative"
    >
      <Heart />
      <b className="count">{count}</b>
    </Link>
  );
}
function HeartButton({ p }: { p: Item }) {
  const { ids, toggle } = useContext(Shop),
    saved = ids.includes(p.id);
  return (
    <button
      className="wish"
      type="button"
      aria-label={
        (saved ? "Remove from wishlist " : "Save to wishlist ") + p.name
      }
      aria-pressed={saved}
      onClick={() => toggle(p.id)}
    >
      <Heart size={19} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
export function Photo({
  src,
  alt,
  fallback,
  sizes = "(max-width:700px) 50vw, 25vw",
}: {
  src?: string | null;
  alt: string;
  fallback?: React.ReactNode;
  sizes?: string;
}) {
  const [failed, fail] = useState("");
  return src &&
    failed !== src &&
    src.startsWith("/") &&
    !src.startsWith("//") ? (
    <Image
      fill
      sizes={sizes}
      src={src}
      alt={alt}
      unoptimized={src.startsWith("/media/")}
      onError={() => fail(src)}
    />
  ) : (
    (fallback ?? <span className="no-photo">Photography unavailable</span>)
  );
}
export function BagButton({
  variant,
  delta,
  children,
}: {
  variant: string;
  delta: number;
  children: React.ReactNode;
}) {
  const [busy, start] = useTransition(),
    [message, set] = useState("");
  return (
    <span>
      <button
        disabled={busy}
        className="bag-action"
        onClick={() =>
          start(async () => {
            set(await changeBag(variant, delta));
          })
        }
      >
        {busy ? "…" : children}
      </button>{" "}
      <span role="status">{message}</span>
    </span>
  );
}
export function Buy({ p }: { p: Item }) {
  const variants = available(p),
    [id, select] = useState(""),
    v = variants.find((v) => v.id === id) ?? variants[0];
  const { customer } = useContext(Shop);
  const [busy, start] = useTransition(),
    [message, set] = useState("");
  if (!v) return <p>Out of stock</p>;
  return (
    <div className="buy">
      <label>
        Size and colour
        <select
          value={v.id}
          onChange={(e) => {
            select(e.target.value);
            set("");
          }}
        >
          {variants.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.size} · {opt.colour} —{" "}
              {money(price(p, opt.price_adjustment))}
            </option>
          ))}
        </select>
      </label>
      {customer ? (
        <button
          className="action"
          disabled={busy}
          onClick={() =>
            start(async () => {
              set((await changeBag(v.id, 1)) || "Added to bag");
            })
          }
        >
          <ShoppingBag size={17} />
          {busy ? "Adding…" : "Add to cart"}
        </button>
      ) : (
        <Link className="action" href="/login">
          Sign in to add to cart
        </Link>
      )}
      <div role="status">
        {message}{" "}
        {message === "Added to bag" && (
          <Link className="underline" href="/cart">
            View bag
          </Link>
        )}
      </div>
    </div>
  );
}
export function Card({ p }: { p: Item }) {
  const modal = useDrawer(),
    live = available(p);
  const href = "/products/" + p.slug;
  const [buy, setBuy] = useState(false);
  return (
    <article className="style-card">
      <div className="frame">
        <Link href={href}>
          <Photo src={p.images[0]?.image_url} alt={p.name} />
        </Link>
        <HeartButton p={p} />
        {p.new_arrival && <small>New arrival</small>}
      </div>
      <Link href={href}>
        <h3>{p.name}</h3>
      </Link>
      <b>{money(price(p))}</b>{" "}
      {p.sale_price !== null && p.sale_price < p.base_price && (
        <del>{money(p.base_price)}</del>
      )}
      <p>
        {live.length
          ? [...new Set(live.map((v) => v.colour))].join(", ") +
            " · " +
            [...new Set(live.map((v) => v.size))].join(" / ")
          : "Out of stock"}
      </p>
      <div className="flex gap-3 flex-wrap mt-3">
        <button
          onClick={() => {
            setBuy(false);
            modal.open();
          }}
        >
          Quick view
        </button>
        {!!live.length && (
          <button
            onClick={() => {
              setBuy(true);
              modal.open();
            }}
          >
            Add to cart
          </button>
        )}
      </div>
      <dialog ref={modal.ref} className="search">
        <button onClick={modal.close} aria-label="Close quick view">
          <X />
        </button>
        <h3>{p.name}</h3>
        <QuickContent p={p} buy={buy} href={href} />
      </dialog>
    </article>
  );
}
function QuickContent({
  p,
  buy,
  href,
}: {
  p: Item;
  buy: boolean;
  href: string;
}) {
  return (
    <>
      {!buy && (
        <>
          <div className="frame">
            <Photo src={p.images[0]?.image_url} alt={p.name} />
          </div>
          <p>{p.short_description}</p>
        </>
      )}
      <Buy p={p} />
      <Link href={href} className="underline">
        Full product details
      </Link>
    </>
  );
}
export function Saved({ items }: { items: Item[] }) {
  const { ids } = useContext(Shop);
  return ids.length ? (
    <div className="z-grid">
      {items
        .filter((p) => ids.includes(p.id))
        .map((p) => (
          <Card key={p.id} p={p} />
        ))}
    </div>
  ) : (
    <p>
      Save a style with the heart icon to find it here.{" "}
      <Link className="underline" href="/products">
        Shop all
      </Link>
    </p>
  );
}
export function Newsletter() {
  const [message, action, busy] = useActionState(subscribe, "");
  return (
    <section className="newsletter">
      <div>
        <h2>Stay in the loop</h2>
        <p>Get ZENSO collection launches and style notes by email.</p>
      </div>
      <form action={action}>
        <div className="flex">
          <input
            aria-label="Your email address"
            name="email"
            type="email"
            maxLength={254}
            required
            placeholder="Your email address"
          />
          <button disabled={busy}>{busy ? "Subscribing…" : "Subscribe"}</button>
        </div>
        <p role="status">{message}</p>
      </form>
    </section>
  );
}
export { HeartButton };
