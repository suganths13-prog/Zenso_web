import { cookies } from "next/headers";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { bag, storefront } from "@/lib/shop/read";
import CatalogUnavailable from "@/components/customer/CatalogUnavailable";
import { money } from "@/lib/catalog/schema";
import { resolveLine } from "@/lib/shop/basket";
import { retryMerge } from "@/lib/shop/actions";
import { BagButton, Photo } from "@/components/customer/Shopping";
import { Action } from "@/components/ui/Controls";
export default async function Cart() {
  const { products, offline } = await storefront();
  if (offline) return <CatalogUnavailable href="/cart" />;
  const [{ items, customer, pending }, jar] = await Promise.all([
    bag(),
    cookies(),
  ]);
  const lines = items.map((item) => ({
    item,
    match: resolveLine(products, item),
  }));
  const sum = (key: "net" | "full") =>
    lines.reduce((s, { match }) => s + (match?.valid ? match[key] : 0), 0);
  const full = sum("full"),
    net = sum("net");
  return (
    <div className="boutique">
      <section className="shopping-bag">
        <h1>Shopping bag</h1>
        {!customer && (
          <p>
            Saved in this browser for 30 days.{" "}
            <Link className="underline" href="/login?next=/cart">
              Sign in to sync your bag
            </Link>
          </p>
        )}
        {pending && (
          <form action={retryMerge} className="plain">
            <button className="underline">
              Retry importing your guest bag
            </button>
          </form>
        )}
        {customer && jar.has("zenso-adjusted") && (
          <p role="status">
            Some guest items were unavailable or adjusted to current stock.
          </p>
        )}
        {!items.length ? (
          <div className="empty-bag">
            <ShoppingBag size={40} />
            <h2>Your bag is empty</h2>
            <Action href="/products">Continue shopping</Action>
          </div>
        ) : (
          <div className="bag-columns">
            <div>
              {lines.map(({ item, match: m }) => (
                <article className="bag-line" key={item.variant}>
                  {m && (
                    <Link
                      href={"/products/" + m.product.slug}
                      className="frame"
                    >
                      <Photo
                        alt={m.product.name}
                        src={m.product.images[0]?.image_url}
                        sizes="120px"
                      />
                    </Link>
                  )}
                  <div>
                    {m ? (
                      <>
                        <Link href={"/products/" + m.product.slug}>
                          <strong>{m.product.name}</strong>
                        </Link>
                        <p>
                          {m.variant.size} · {m.variant.colour}
                        </p>
                      </>
                    ) : (
                      <p>Style unavailable</p>
                    )}
                    {!m?.valid && (
                      <p className="text-cherry">
                        Unavailable at this quantity. Adjust or remove this
                        item.
                      </p>
                    )}
                    <div className="flex items-center gap-2 flex-wrap">
                      {item.quantity > 1 && !!m?.limit && (
                        <BagButton
                          variant={item.variant}
                          delta={-1}
                          member={customer}
                        >
                          −
                        </BagButton>
                      )}
                      <span>Qty {item.quantity}</span>
                      {m && item.quantity < m.limit && (
                        <BagButton
                          variant={item.variant}
                          delta={1}
                          member={customer}
                        >
                          +
                        </BagButton>
                      )}
                      <BagButton
                        variant={item.variant}
                        delta={0}
                        member={customer}
                      >
                        Remove
                      </BagButton>
                    </div>
                  </div>
                  {m?.valid && <b>{money(m.net / 100)}</b>}
                </article>
              ))}
              <Link className="underline" href="/products">
                Continue shopping
              </Link>
            </div>
            <aside>
              <h2>Order summary</h2>
              <div className="line">
                Subtotal <span>{money(full / 100)}</span>
              </div>
              {full > net && (
                <div className="line text-cherry">
                  Savings <span>− {money((full - net) / 100)}</span>
                </div>
              )}
              <div className="line">
                <b>Estimated total</b>
                <b>{money(net / 100)}</b>
              </div>
              <small>Available items only. Delivery charges excluded.</small>
              {net > 0 && !pending && lines.every((l) => l.match?.valid) ? (
                <Link
                  className="action w-full justify-center my-4"
                  href="/checkout"
                >
                  Proceed to checkout
                </Link>
              ) : (
                <p>
                  Resolve unavailable items and check the total to continue.
                </p>
              )}
              <p>Your bag does not reserve stock.</p>
            </aside>
          </div>
        )}
      </section>
    </div>
  );
}
