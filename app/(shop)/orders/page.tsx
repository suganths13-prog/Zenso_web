import { checkRole } from "@/lib/auth/check-role";
import { Action } from "@/components/ui/Controls";
export default async function Orders() {
  await checkRole("customer", "orders");
  return (
    <section className="center">
      <h1>My orders</h1>
      <p>Order history is coming soon.</p>
      <Action href="/account">My account</Action>
    </section>
  );
}
