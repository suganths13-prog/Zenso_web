import { checkRole } from "@/lib/auth/check-role";
import { ProfileForm } from "@/components/customer/Account";
import { createClient } from "@/lib/supabase/server";
export default async function Profile() {
  const user = await checkRole("customer", "account", "/account/profile");
  const { data, error } = await (
    await createClient()
  )
    .from("profiles")
    .select("contact_phone,phone")
    .eq("id", user.id)
    .single();
  if (error) throw Error("Profile unavailable");
  return (
    <section>
      <h1>Personal details</h1>
      <ProfileForm
        name={user.full_name}
        email={user.email ?? ""}
        phone={data.contact_phone ?? data.phone ?? ""}
      />
    </section>
  );
}
