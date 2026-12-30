import { Action } from "@/components/ui/Controls";
import { ShoppingBag } from "lucide-react";
export default function Bag() {
  return (
    <section className="center">
      <ShoppingBag />
      <h1>Your bag is empty</h1>
      <Action href="/products">Browse styles</Action>
    </section>
  );
}
