import Sidebar from "@/components/shared/Sidebar";
import { sections } from "@/lib/utils/access";
export const metadata = { title: "ZENSO · Admin", robots: { index: false } };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="panel admin">
      <Sidebar area="admin" items={sections.admin} />
      <main>{children}</main>
    </div>
  );
}
