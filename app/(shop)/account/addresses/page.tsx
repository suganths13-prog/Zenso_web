import { checkRole } from "@/lib/auth/check-role";
import { AddressForm } from "@/components/customer/Account";
import { createClient } from "@/lib/supabase/server";
export default async function Addresses() {
  const user = await checkRole("customer", "account", "/account/addresses");
  const { data, error } = await (
    await createClient()
  )
    .from("addresses")
    .select("*")
    .eq("user_id", user.id)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw Error("Addresses unavailable");
  return (
    <section>
      <h1>Delivery addresses</h1>
      <AddressForm />
      {!data.length && <p>No addresses saved yet.</p>}
      {data.map((row) => (
        <AddressForm row={row} key={row.id} />
      ))}
    </section>
  );
}
