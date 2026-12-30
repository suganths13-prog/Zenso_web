import Directory from "@/components/admin/Directory";
import { checkRole } from "@/lib/auth/check-role";
import { sections } from "@/lib/utils/access";
import { notFound } from "next/navigation";
import Overview from "@/components/admin/Overview";
export default async function Page({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!sections.admin.some((s) => s === section)) notFound();
  await checkRole("admin", section);
  return (
    <>
      <header className="flex justify-between items-center mb-7 gap-2">
        <h1 className="capitalize">{section}</h1>
        <span className="badge">
          {section === "staff" ? "Live accounts" : "Demo data"}
        </span>
      </header>
      {section === "staff" ? <Directory /> : <Overview section={section} />}
    </>
  );
}
