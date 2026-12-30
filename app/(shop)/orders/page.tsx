import { Action } from "@/components/ui/Controls";
export default function Orders() {
  return (
    <section className="center">
      <h1>My orders</h1>
      <p>Order history will be available when sign-in launches.</p>
      <Action href="/login">Sign in</Action>
    </section>
  );
}
