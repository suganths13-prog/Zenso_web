import "@/styles/checkout.css";
import { checkRole } from "@/lib/auth/check-role";
import { createClient } from "@/lib/supabase/server";
import CatalogUnavailable from "@/components/customer/CatalogUnavailable";
import { bag, storefront } from "@/lib/shop/read";
import { resolveLine } from "@/lib/shop/basket";
import { money } from "@/lib/catalog/schema";
import { mobile, pin, settings } from "@/lib/checkout/validation";
import { enabled } from "@/lib/checkout/gateway";
import { ProfileForm, AddressForm } from "@/components/customer/Account";
import { Photo } from "@/components/customer/Shopping";
import { Action } from "@/components/ui/Controls";
import Submit from "@/components/checkout/Submit";
import Link from "next/link";
export default async function Checkout() {
  const user = await checkRole("customer", "checkout", "/checkout");
  const { products, offline } = await storefront(true);
  if (offline) return <CatalogUnavailable href="/checkout" />;
  const db = await createClient();
  const [cart, addresses, profile, configuration] = await Promise.all([
    bag(),
    db
      .from("addresses")
      .select("*")
      .eq("user_id", user.id)
      .order("is_default", { ascending: false }),
    db
      .from("profiles")
      .select("contact_phone,phone")
      .eq("id", user.id)
      .single(),
    db.rpc("checkout_options"),
  ]);
  if (addresses.error || profile.error || configuration.error)
    throw Error("Checkout unavailable");
  const { delivery, cod } = settings.parse(configuration.data);
  const phone = profile.data.contact_phone || profile.data.phone || "";
  const validPhone = mobile.safeParse(phone).success && !!user.full_name.trim();
  const options = addresses.data.filter(
    (a) =>
      mobile.safeParse(a.phone).success &&
      pin.safeParse(a.pincode).success &&
      [a.full_name, a.street, a.house_number, a.city, a.state].every((v) =>
        v.trim(),
      ),
  );
  const lines = cart.items
    .map((i) => ({ i, m: resolveLine(products, i) }))
    .sort((a, b) => a.i.variant.localeCompare(b.i.variant));
  if (!lines.length || cart.pending || lines.some((r) => !r.m?.valid))
    return (
      <section className="center">
        <h1>Review your bag</h1>
        <p>
          {!lines.length
            ? "Your bag is empty."
            : "Resolve unavailable items or import your guest bag before ordering."}
        </p>
        <Action href="/cart">View bag</Action>
      </section>
    );
  const fee = Math.round(delivery * 100);
  const gross = lines.reduce((s, r) => s + r.m!.full, 0),
    net = lines.reduce((s, r) => s + r.m!.net, 0);
  const quote = {
    fee,
    lines: lines.map(({ i, m }): [string, number, number] => [
      i.variant,
      i.quantity,
      m!.net / i.quantity,
    ]),
  };
  return (
    <div className="boutique">
      <section className="checkout">
        <h1>Checkout</h1>
        <div className="checkout-grid">
          <div>
            <article>
              <h2>01 &nbsp; Customer information</h2>
              <p>
                {user.full_name} · {user.email}
              </p>
              <p>{phone}</p>
              <details open={!validPhone}>
                <summary>Edit contact details</summary>
                <ProfileForm
                  name={user.full_name}
                  email={user.email ?? ""}
                  phone={phone}
                />
              </details>
              {!validPhone && (
                <p role="alert">
                  Save your name and a valid Indian mobile number to continue.
                </p>
              )}
            </article>
            <article>
              <h2>02 &nbsp; Delivery address</h2>
              {addresses.data.map((a) => (
                <div key={a.id}>
                  {options.includes(a) ? (
                    <label className="choose-address">
                      <input
                        type="radio"
                        required
                        name="destination"
                        value={a.id}
                        defaultChecked={options[0] === a}
                        form="place-order"
                      />
                      Deliver to {a.full_name} · {a.pincode}
                    </label>
                  ) : (
                    <p role="alert">
                      Update this address with a valid mobile number and Indian
                      PIN code.
                    </p>
                  )}
                  <AddressForm row={a} />
                </div>
              ))}
              <AddressForm />
              <label>
                Delivery instructions (optional)
                <textarea
                  name="instructions"
                  form="place-order"
                  rows={3}
                  maxLength={500}
                />
              </label>
            </article>
          </div>
          <div>
            <article>
              <h2>03 &nbsp; Order summary</h2>
              {lines.map(({ i, m }) => (
                <div className="checkout-line" key={i.variant}>
                  <div className="frame">
                    <Photo
                      src={m!.product.images[0]?.image_url}
                      alt={m!.product.name}
                      sizes="72px"
                    />
                  </div>
                  <div>
                    <strong>{m!.product.name}</strong>
                    <p>
                      {m!.variant.size} · {m!.variant.colour}
                    </p>
                    <small>
                      {i.quantity} × {money(m!.net / i.quantity / 100)}
                    </small>
                  </div>
                  <b>{money(m!.net / 100)}</b>
                </div>
              ))}
              <Link className="underline" href="/cart">
                Edit bag
              </Link>
              {Object.entries({
                Subtotal: gross,
                Discount: gross - net,
                Delivery: fee,
                Total: net + fee,
              }).map(([label, v]) => (
                <div key={label} className="line">
                  {label}
                  <b>
                    {label === "Discount" && v ? "− " : ""}
                    {money(v / 100)}
                  </b>
                </div>
              ))}
            </article>
            <Submit
              key={JSON.stringify(quote)}
              token={crypto.randomUUID()}
              quote={quote}
              phone={phone}
              cod={cod}
              online={enabled()}
              disabled={!options.length || !validPhone || net + fee <= 0}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
