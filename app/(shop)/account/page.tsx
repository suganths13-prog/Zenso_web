import { logout } from "@/lib/auth/actions";
import { checkRole } from "@/lib/auth/check-role";
import { NameForm } from "@/components/shared/AccountForms";
export default async function Account() {
  const user = await checkRole("customer", "account");
  return (
    <section className="center">
      <h1>My account</h1>
      <p>{user.email}</p>
      <small>User ID · {user.id}</small>
      <NameForm name={user.full_name} />
      <form className="plain" action={logout.bind(null, "customer")}>
        <button className="text-cherry">Log out</button>
      </form>
    </section>
  );
}
