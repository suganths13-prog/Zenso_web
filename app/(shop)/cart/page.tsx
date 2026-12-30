import { checkRole } from "@/lib/auth/check-role";
import { bag } from "@/lib/shop/read";
import { readCatalog } from "@/lib/catalog/read";
import { price } from "@/lib/shop/filter";
import { money } from "@/lib/catalog/schema";
import { BagButton, Photo } from "@/components/customer/Shopping";
import { Action } from "@/components/ui/Controls";
import Link from "next/link";
export default async function Page() {
  await checkRole("customer", "cart");
  const [{ items }, { products }] = await Promise.all([bag(), readCatalog()]);
  let total = 0;
  return (
    <div className="boutique">
      <section>
        <h1>{items.length ? "Your bag" : "Your bag is empty"}</h1>
        {items.map((i) => {
          const p = products.find((p) => p.id === i.product_id),
            v = p?.variants.find((v) => v.id === i.variant_id);
          const valid = p && v && v.stock_quantity >= i.quantity;
          const sum = valid ? price(p, v.price_adjustment) * i.quantity : 0;
          total += sum;
          return (
            <article key={i.id} className="bag-row">
              {p && v && (
                <>
                  <div className="frame">
                    <Photo src={p.images[0]?.image_url} alt={p.name} />
                  </div>
                  <Link href={"/products/" + p.slug}>
                    {p.name} · {v.size} · {v.colour}
                  </Link>
                </>
              )}
              <b>{valid ? money(sum) : "Unavailable at this quantity"}</b>
              <BagButton variant={i.variant_id} delta={-1}>
                −
              </BagButton>
              {i.quantity}
              <BagButton variant={i.variant_id} delta={1}>
                +
              </BagButton>
              <BagButton variant={i.variant_id} delta={0}>
                Remove
              </BagButton>
            </article>
          );
        })}
        {!!items.length && (
          <p className="my-6">Subtotal for available items · {money(total)}</p>
        )}
        <Action href="/products">Browse styles</Action>
      </section>
    </div>
  );
}
