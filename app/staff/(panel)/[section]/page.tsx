import { checkRole } from "@/lib/auth/check-role";
import { sections } from "@/lib/utils/access";
import { notFound } from "next/navigation";
import Staff from "@/components/staff/Overview";
import { OrderList, People } from "@/components/shared/Orders";
import { NameForm } from "@/components/shared/AccountForms";
import { createClient } from "@/lib/supabase/server";
import { Box } from "@/components/ui/Data";
import type { Query } from "@/lib/orders/read";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<Query>;
}) {
  const { section } = await params;
  if (!sections.staff.some((s) => s === section)) notFound();
  const user = await checkRole("staff", section);
  let body;
  if (section === "profile") {
    const { data, error } = await (
      await createClient()
    )
      .from("staff_profiles")
      .select("employee_code")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) throw Error("Unable to load employee profile");
    body = (
      <div className="catalog fulfillment">
        <Box title={user.full_name || "Staff profile"}>
          <p>{user.email}</p>
          <p className="line">Staff ID · {data?.employee_code ?? user.id}</p>
          <p className="line capitalize">
            {user.role}{" "}
            <span className="badge">
              {user.is_active ? "Active" : "Inactive"}
            </span>
          </p>
          <NameForm name={user.full_name} staff />
        </Box>
      </div>
    );
  } else if (section === "orders")
    body = <OrderList area="staff" query={await searchParams} />;
  else if (section === "customers") body = <People area="staff" />;
  else body = <Staff />;
  return (
    <>
      <header className="mb-7">
        <h1 className="capitalize">{section}</h1>
        {section === "dashboard" && (
          <p>Assigned to {user.full_name || user.email} · All dates in IST</p>
        )}
      </header>
      {body}
    </>
  );
}
