import Sidebar from "@/components/shared/Sidebar";
import { sections } from "@/lib/utils/access";
export const metadata = { title: "ZENSO · Staff", robots: { index: false } };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="panel staff">
      <Sidebar area="staff" items={sections.staff} />
      <main>{children}</main>
    </div>
  );
}
