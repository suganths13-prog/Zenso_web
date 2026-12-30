import { Listing } from "@/components/customer/Edit";
import type { Params } from "@/lib/shop/filter";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  return (
    <div className="boutique">
      <Listing params={await searchParams} />
    </div>
  );
}
