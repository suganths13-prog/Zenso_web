import Details from "@/components/orders/Details";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <Details area="staff" id={(await params).id} />;
}
