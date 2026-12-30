import { Saved } from "@/components/customer/Shopping";
import { readCatalog } from "@/lib/catalog/read";
export default async function Page() {
  return (
    <div className="boutique">
      <section>
        <h1>Wishlist</h1>
        <p className="mb-6">Saved on this device.</p>
        <Saved items={(await readCatalog()).products} />
      </section>
    </div>
  );
}
