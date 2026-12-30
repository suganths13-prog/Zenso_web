import { readCatalog } from "@/lib/catalog/read";
import Toolbar from "@/components/admin/Toolbar";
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
  const alerts = (await readCatalog(true)).products
    .flatMap((p) => p.variants)
    .filter((v) => v.stock_quantity <= 5).length;
  return (
    <div className="panel admin">
      <Sidebar
        area="admin"
        items={sections.admin.filter(
          (x) => x !== "settings" || user.role === "super_admin",
        )}
      />
      <main>
        <Toolbar
          name={user.full_name || user.email || "Admin"}
          role={user.role}
          alerts={alerts}
        />
        {children}
      </main>
    </div>
  );
}
