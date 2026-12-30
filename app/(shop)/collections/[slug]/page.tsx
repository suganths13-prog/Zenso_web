import { Listing } from "@/components/customer/Edit";
import type { Params } from "@/lib/shop/filter";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Params>;
}) {
  return (
    <div className="boutique">
      <Listing slug={(await params).slug} params={await searchParams} />
    </div>
  );
}
