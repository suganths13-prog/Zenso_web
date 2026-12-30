import Login from "@/components/shared/Login";
import { getUser } from "@/lib/auth/get-user";
import { redirect } from "next/navigation";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  if (!(await getUser()).profile) redirect("/login?reason=expired");
  return <Login role="reset" reason={(await searchParams).reason} />;
}
