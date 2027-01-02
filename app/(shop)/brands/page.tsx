import Brands from "@/components/customer/Brands";
import { Heading } from "@/components/customer/Edit";
export default function BrandDirectory() {
  return (
    <div className="boutique flagship">
      <section>
        <Heading href="/products" label="All clothing">
          Shop by Brand
        </Heading>
        <Brands />
      </section>
    </div>
  );
}
