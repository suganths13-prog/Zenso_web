import { checkRole } from "@/lib/auth/check-role";
import Sidebar from "@/components/shared/Sidebar";
import { sections } from "@/lib/utils/access";
export const metadata = { title: "ZENSO · Admin", robots: { index: false } };
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await checkRole("admin");
  return (
    <div className="panel admin">
      <Sidebar
        area="admin"
        items={sections.admin.filter(
          (x) => x !== "settings" || user.role === "super_admin",
        )}
      />
      <main>{children}</main>
    </div>
  );
}
