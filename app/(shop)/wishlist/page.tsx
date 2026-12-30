import { bag, storefront } from "@/lib/shop/read";
import { Saved } from "@/components/customer/Shopping";
import CatalogUnavailable from "@/components/customer/CatalogUnavailable";
export default async function Page() {
  const { products, offline } = await storefront();
  if (offline) return <CatalogUnavailable href="/wishlist" />;
  return (
    <div className="boutique">
      <section>
        <h1>Wishlist</h1>
        <p className="mb-6">
          {(await bag()).customer
            ? "Saved to your account."
            : "Saved on this device."}
        </p>
        <Saved items={products} />
      </section>
    </div>
  );
}
