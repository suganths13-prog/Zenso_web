import { createClient } from "@/lib/supabase/server";
import { Box, Table } from "@/components/ui/Data";
import { AccessForm } from "@/components/shared/AccountForms";
import { checkRole } from "@/lib/auth/check-role";
export default async function Directory() {
  const actor = await checkRole("admin", "staff");
  const { data, error } = await (
    await createClient()
  )
    .from("profiles")
    .select("id,email,role,is_active")
    .neq("role", "customer")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error)
    return (
      <Box title="Team directory">
        Unable to load accounts. Please try again.
      </Box>
    );
  return (
    <>
      <Box title="Team directory">
        {data.length ? (
          <Table
            headers={["User ID", "Email", "Role", "Access"]}
            rows={data.map((p) => [
              p.id,
              p.email ?? "—",
              p.role,
              p.is_active ? "Active" : "Inactive",
            ])}
          />
        ) : (
          <p>No team members to display yet.</p>
        )}
      </Box>
      <AccessForm superAdmin={actor.role === "super_admin"} />
    </>
  );
}
