"use client";
import {
  createContext,
  useState,
  useRef,
  useContext,
  use,
  useEffect,
  useTransition,
  useActionState,
} from "react";
import { Heart, X, ShoppingBag } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Item } from "@/lib/catalog/read";
import { available, price, brandOf, onSale, recent } from "@/lib/shop/filter";
import { money } from "@/lib/catalog/schema";
import { saveWish, changeBag, subscribe } from "@/lib/shop/actions";
import { useDrawer } from "@/hooks/useDrawer";

type Session = { customer: boolean; wishes: string[]; active: string[] };
const Shop = createContext<{
  session: Promise<Session>;
  local: string[];
  saving: boolean;
  toggle: (id: string, session: Session) => void;
} | null>(null);

// Only controls that need account state suspend. The campaign and static
// content can render while the customer request is still in flight.
function useShop() {
  const context = useContext(Shop);
  if (!context) throw Error("Missing shopping provider");
  const session = use(context.session);
  const { customer, wishes, active } = session;
  return {
    customer,
    saving: context.saving,
    ids: (customer ? wishes : context.local).filter((i) => active.includes(i)),
    toggle: (id: string) => context.toggle(id, session),
  };
}
export function Shopping({
  demo = false,
  session,
  children,
}: {
  demo?: boolean;
  session: Promise<Session>;
  children: React.ReactNode;
}) {
  const [ids, set] = useState<string[]>([]);
  const [warning, warn] = useState("");
  const key = demo ? "zenso:demo:wishlist" : "zenso:wishlist";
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
  }, [key]);
  const [saving, startSave] = useTransition();
  function toggle(id: string, { customer, wishes }: Session) {
    if (customer) {
      startSave(async () => {
        const error = await saveWish(id, !wishes.includes(id));
        warn(error);
      });
      return;
    }
    const next = ids.includes(id) ? ids.filter((v) => v !== id) : [...ids, id];
    set(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      warn("Saved for this visit only.");
    }
  }
  return (
    <Shop.Provider value={{ session, local: ids, saving, toggle }}>
      {warning && <p role="alert">{warning}</p>}
      {children}
    </Shop.Provider>
  );
}
export function WishLink() {
  const count = useShop().ids.length;
  return (
    <Link
      prefetch={false}
      href="/wishlist"
      aria-label={"Wishlist, " + count + " items"}
      className="relative"
    >
      <Heart />
      {count > 0 && <b className="count">{count}</b>}
    </Link>
  );
}
function HeartButton({ p }: { p: Item }) {
  const { ids, toggle, saving } = useShop(),
    saved = ids.includes(p.id);
  return (
    <button
      className="wish"
      disabled={saving}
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
      unoptimized={src.startsWith("/media/") || src.endsWith(".webp")}
      onError={() => fail(src)}
    />
  ) : (
    (fallback ?? <span className="no-photo">Photography unavailable</span>)
  );
}
export function BagButton({
  variant,
  delta,
  member,
  children,
}: {
  variant: string;
  delta: number;
  member: boolean;
  children: React.ReactNode;
}) {
  const [busy, start] = useTransition(),
    [message, set] = useState("");
  return (
    <span>
      <button
        disabled={busy}
        className="bag-action"
        aria-label={
          delta === 1
            ? "Increase quantity"
            : delta === -1
              ? "Decrease quantity"
              : "Remove item"
        }
        onClick={() =>
          start(async () => {
            set(await changeBag(variant, delta, false, member));
          })
        }
      >
        {busy ? "…" : children}
      </button>{" "}
      <span role="status">{message}</span>
    </span>
  );
}
export function Buy({
  p,
  move = false,
  rail = false,
}: {
  p: Item;
  move?: boolean;
  rail?: boolean;
}) {
  const router = useRouter();
  const live = available(p);
  const [colour, choose] = useState(live[0]?.colour ?? "");
  const [size, select] = useState("");
  const [qty, count] = useState(1);
  const [busy, start] = useTransition(),
    [message, set] = useState("");
  const { customer, toggle } = useShop();
  const variant = live.find((v) => v.colour === colour && v.size === size);
  const limit = Math.min(999, variant?.stock_quantity ?? 1);
  const amount = variant?.price_adjustment ?? 0;
  const reset = () => {
    count(1);
    set("");
  };
  function add(now = false) {
    if (!variant || !Number.isInteger(qty) || qty < 1 || qty > limit) {
      set("Select an available size and quantity.");
      return;
    }
    start(async () => {
      const problem = await changeBag(variant.id, qty, move, customer);
      if (!problem && move && !customer) toggle(p.id);
      set(problem || "Added to bag");
      if (now && !problem) router.push(customer ? "/checkout" : "/cart");
    });
  }
  return (
    <div className="purchase">
      <div className="buy-price">
        {money(price(p, amount))}{" "}
        {p.sale_price !== null && p.sale_price < p.base_price && (
          <del>{money(p.base_price + amount)}</del>
        )}
      </div>
      <small>SKU · {variant?.sku ?? p.sku}</small>
      {!live.length ? (
        <p>Out of stock</p>
      ) : (
        <>
          <fieldset>
            <legend>Colour</legend>
            {[...new Set(p.variants.map((v) => v.colour))].map((c) => (
              <button
                key={c}
                disabled={busy || !live.some((v) => v.colour === c)}
                aria-pressed={colour === c}
                onClick={() => {
                  choose(c);
                  select("");
                  reset();
                }}
              >
                {c}
              </button>
            ))}
          </fieldset>
          <fieldset>
            <legend>Size</legend>
            {[...new Set(p.variants.map((v) => v.size))].map((s) => (
              <button
                key={s}
                disabled={
                  busy || !live.some((v) => v.size === s && v.colour === colour)
                }
                aria-pressed={size === s}
                onClick={() => {
                  select(s);
                  reset();
                }}
              >
                {s}
              </button>
            ))}
          </fieldset>
          <p>
            {variant
              ? variant.stock_quantity + " in stock"
              : "Select a size to check stock"}
          </p>
          <div className="buy-row">
            <div className="qty">
              <button
                disabled={busy || qty <= 1}
                aria-label="Decrease quantity"
                onClick={() => {
                  count(qty - 1);
                  set("");
                }}
              >
                −
              </button>
              <output>{qty}</output>
              <button
                disabled={busy || qty >= limit}
                aria-label="Increase quantity"
                onClick={() => {
                  count(qty + 1);
                  set("");
                }}
              >
                +
              </button>
            </div>
            <button
              className="action"
              disabled={busy || !variant || qty > limit}
              onClick={() => add()}
            >
              <ShoppingBag size={18} />
              {busy
                ? "Adding…"
                : move
                  ? "Move to cart"
                  : rail
                    ? "Add to bag"
                    : "Add to cart"}
            </button>
            {rail && (
              <button
                className="action"
                disabled={busy || !variant || qty > limit}
                onClick={() => add(true)}
              >
                {customer ? "Buy now" : "Add & review bag"}
              </button>
            )}
          </div>
          <div role="status">
            {message}{" "}
            {message === "Added to bag" && (
              <Link className="underline" href="/cart">
                View bag
              </Link>
            )}
          </div>
        </>
      )}
    </div>
  );
}
export function Card({ p, move = false }: { p: Item; move?: boolean }) {
  const modal = useDrawer(),
    live = available(p);
  const adjustment = live.length
    ? Math.min(...live.map((v) => v.price_adjustment))
    : 0;
  const original = p.base_price + adjustment,
    payable = price(p, adjustment);
  const [arrival] = useState(() => recent(p, Date.now()));
  const href = "/products/" + p.slug;
  const [buy, setBuy] = useState(false);
  return (
    <article className="style-card">
      <div className="frame">
        <Link href={href}>
          <Photo src={p.images[0]?.image_url} alt={p.name} />
        </Link>
        <HeartButton p={p} />
        {arrival && <small>New Arrival</small>}
        {onSale(p) && (
          <small className="sale-tag">
            Sale · {Math.round((100 * (original - payable)) / original)}% off
          </small>
        )}
      </div>
      <Link href={href}>
        <span className="maker">{brandOf(p)}</span>
        <h3>{p.name}</h3>
      </Link>
      <b>
        {live.some((v) => v.price_adjustment !== adjustment) ? "From " : ""}
        {money(payable)}
      </b>{" "}
      {p.sale_price !== null && p.sale_price < p.base_price && (
        <del>{money(original)}</del>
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
            {move ? "Move to cart" : "Add to cart"}
          </button>
        )}
      </div>
      <dialog ref={modal.ref} className="search">
        <button onClick={modal.close} aria-label="Close quick view">
          <X />
        </button>
        <span className="maker">{brandOf(p)}</span>
        <h3>{p.name}</h3>
        <QuickContent move={move} p={p} buy={buy} href={href} />
      </dialog>
    </article>
  );
}
function QuickContent({
  move,
  p,
  buy,
  href,
}: {
  p: Item;
  buy: boolean;
  move: boolean;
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
      <Buy p={p} move={move} />
      <Link href={href} className="underline">
        Full product details
      </Link>
    </>
  );
}
export function Saved({ items }: { items: Item[] }) {
  const { ids } = useShop();
  return ids.length ? (
    <div className="z-grid">
      {items
        .filter((p) => ids.includes(p.id))
        .map((p) => (
          <Card key={p.id} p={p} move />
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
export function Newsletter({ rail = false }: { rail?: boolean }) {
  const [message, action, busy] = useActionState(subscribe, "");
  return (
    <section className="newsletter">
      <div>
        <h2>{rail ? "Be first on the rail." : "Stay in the loop"}</h2>
        <p>
          {rail
            ? "New collections, limited drops and exclusive releases."
            : "Get ZENSO collection launches and style notes by email."}
        </p>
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

// Keep editorial photos outside the browser's initial lazy-load window.
export function NearFrame({ children }: { children: React.ReactNode }) {
  const frame = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!window.IntersectionObserver) {
      setReady(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setReady(true);
          observer.disconnect();
        }
      },
      { rootMargin: "180px" },
    );
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="frame" ref={frame}>
      {ready ? children : <noscript>{children}</noscript>}
    </div>
  );
}
