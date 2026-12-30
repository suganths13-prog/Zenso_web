import Login from "@/components/shared/Login";
import { returnPath } from "@/lib/shop/basket";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string; next?: string }>;
}) {
  const { reason, next } = await searchParams;
  return <Login role="register" reason={reason} next={returnPath(next)} />;
}
