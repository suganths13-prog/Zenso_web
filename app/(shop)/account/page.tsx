import Link from "next/link";
import { logout } from "@/lib/auth/actions";
import { checkRole } from "@/lib/auth/check-role";
import { NameForm } from "@/components/shared/AccountForms";
export default async function Account() {
  const user = await checkRole("customer", "account");
  return (
    <section className="center">
      <h1>My account</h1>
      <p>{user.email}</p>
      <nav className="flex gap-5 text-cherry">
        <Link href="/orders">My orders</Link>
        <Link href="/wishlist">Wishlist</Link>
        <Link href="/cart">Bag</Link>
      </nav>
      <NameForm name={user.full_name} />
      <form className="plain" action={logout.bind(null, "customer")}>
        <button className="text-cherry">Log out</button>
      </form>
    </section>
  );
}
