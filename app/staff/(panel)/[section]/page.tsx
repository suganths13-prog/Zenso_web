import { checkRole } from "@/lib/auth/check-role";
import { sections } from "@/lib/utils/access";
import { notFound } from "next/navigation";
import Overview from "@/components/staff/Overview";
export default async function Page({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!sections.staff.some((s) => s === section)) notFound();
  const user = await checkRole("staff", section);
  return (
    <>
      <header className="flex justify-between items-center mb-7 gap-2">
        <h1 className="capitalize">{section}</h1>
        {section !== "profile" && <span className="badge">Demo data</span>}
      </header>
      {section === "profile" ? (
        <section className="box">
          <h2>{user.full_name}</h2>
          {user.email}
        </section>
      ) : (
        <Overview section={section} />
      )}
    </>
  );
}
