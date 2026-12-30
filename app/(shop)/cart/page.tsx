import { checkRole } from "@/lib/auth/check-role";
import { Action } from "@/components/ui/Controls";
import { ShoppingBag } from "lucide-react";
export default async function Bag() {
  await checkRole("customer", "cart");
  return (
    <section className="center">
      <ShoppingBag />
      <h1>Your bag is empty</h1>
      <Action href="/products">Browse styles</Action>
    </section>
  );
}
