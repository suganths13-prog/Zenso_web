import Edit from "@/components/customer/Edit";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  return <Edit mode="products" slug={(await searchParams).category} />;
}
