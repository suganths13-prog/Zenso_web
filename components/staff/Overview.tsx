import {
  ShoppingBag,
  Clock,
  PackageCheck,
  Truck,
  CheckCheck,
} from "lucide-react";
import Link from "next/link";
import { Metric, Box } from "@/components/ui/Data";
import { Orders, Breakdown } from "@/components/shared/Orders";
import { summary } from "@/lib/orders/read";
import { when } from "@/lib/orders/workflow";
const cards = [
  ["Total orders", "", ShoppingBag],
  ["New orders", "pending", Clock],
  ["Processing", "processing", PackageCheck],
  ["Shipped", "shipped", Truck],
  ["Delivered", "delivered", CheckCheck],
] as const;
export default async function Staff() {
  const rows = await summary("staff");
  return (
    <div className="catalog fulfillment">
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
        {cards.map(([label, s, icon]) => (
          <Link key={label} href={"/staff/orders" + (s ? "?status=" + s : "")}>
            <Metric
              label={label}
              value={String(
                s
                  ? rows.filter((r) => r.order_status === s).length
                  : rows.length,
              )}
              icon={icon}
            />
          </Link>
        ))}
      </div>
      <Box title="Recent orders">
        <Orders rows={rows.slice(0, 5)} area="staff" compact />
        <Link className="minor mt-4" href="/staff/orders">
          All assigned orders →
        </Link>
      </Box>
      <div className="grid gap-5 md:grid-cols-2">
        <Breakdown rows={rows} area="staff" />
        <Box title="Latest customer activity">
          {rows.length ? (
            rows.slice(0, 5).map((o) => (
              <Link
                className="line justify-between flex-wrap"
                key={o.id}
                href={"/staff/orders/" + o.id}
              >
                <span>
                  {o.customer_name || "Customer"} placed {o.order_number}
                </span>
                <small>{when(o.created_at)} IST</small>
              </Link>
            ))
          ) : (
            <p className="empty">
              New customer orders will appear here when assigned.
            </p>
          )}
        </Box>
      </div>
      <Box title="Quick actions">
        <div className="flex flex-wrap gap-3">
          <Link href="/staff/orders?status=pending" className="action">
            Review new orders
          </Link>
          <Link href="/staff/orders?status=packed" className="minor">
            Ready to ship
          </Link>
          <Link className="minor" href="/staff/customers">
            Find customers
          </Link>
        </div>
      </Box>
    </div>
  );
}
