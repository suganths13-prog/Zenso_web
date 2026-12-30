import { bag } from "@/lib/shop/read";
import { Saved } from "@/components/customer/Shopping";
import { readCatalog } from "@/lib/catalog/read";
export default async function Page() {
  return (
    <div className="boutique">
      <section>
        <h1>Wishlist</h1>
        <p className="mb-6">
          {(await bag()).customer
            ? "Saved to your account."
            : "Saved on this device."}
        </p>
        <Saved items={(await readCatalog()).products} />
      </section>
    </div>
  );
}
