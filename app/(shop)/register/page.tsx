import Login from "@/components/shared/Login";
import { getUser } from "@/lib/auth/get-user";
import { redirect } from "next/navigation";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  return <Login role="register" reason={(await searchParams).reason} />;
}
