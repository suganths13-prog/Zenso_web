import { checkRole } from "@/lib/auth/check-role";
import Sidebar from "@/components/shared/Sidebar";
import { sections } from "@/lib/utils/access";
export const metadata = { title: "ZENSO · Staff", robots: { index: false } };
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await checkRole("staff");
  return (
    <div className="panel staff">
      <Sidebar area="staff" items={sections.staff} />
      <main>{children}</main>
    </div>
  );
}
