import Details from "@/components/orders/Details";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <Details area="admin" id={(await params).id} />;
}
