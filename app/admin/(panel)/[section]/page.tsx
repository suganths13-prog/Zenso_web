import { sections } from "@/lib/utils/access";
import { notFound } from "next/navigation";
import Overview from "@/components/admin/Overview";
export const dynamicParams = false;
export function generateStaticParams() {
  return sections.admin.map((section) => ({ section }));
}
export default async function Page({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!sections.admin.some((s) => s === section)) notFound();
  return (
    <>
      <header className="flex justify-between items-center mb-7 gap-2">
        <h1 className="capitalize">{section}</h1>
        <span className="badge">Demo data</span>
      </header>
      <Overview section={section} />
    </>
  );
}
