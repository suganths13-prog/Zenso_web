import { PaymentAction } from "@/components/checkout/PaymentAdmin";
import { enabled } from "@/lib/checkout/gateway";
import Link from "next/link";
import { Box } from "@/components/ui/Data";
import { Badge, DataGrid } from "@/components/shared/Orders";
import { money } from "@/lib/catalog/schema";
import { details } from "@/lib/orders/read";
import { options, title, when } from "@/lib/orders/workflow";
import { ItemPhoto } from "./Controls";
import Controls from "./Controls";
import type { Panel } from "@/types";
export default async function Details({
  area,
  id,
}: {
  area: Panel;
  id: string;
}) {
  const { data: o, team } = await details(area, id);
  const allowed = ["requested", "pending", "review"].includes(
    o.refund_status ?? "",
  )
    ? []
    : options(o, area === "admin");
  const closed = ["cancelled", "delivered"].includes(o.order_status);
  const timeline = o.order_status_history.sort((a, b) =>
    a.created_at.localeCompare(b.created_at),
  );
  return (
    <div className="catalog fulfillment">
      <Link href={"/" + area + "/orders"}>← Orders</Link>
      <header>
        <h1>{o.order_number}</h1>
        <div className="flex items-center flex-wrap gap-3">
          <Badge value={o.order_status} />
          {when(o.created_at)} IST
        </div>
      </header>
      <div className="ordercolumns">
        <div className="grid gap-5 min-w-0 content-start">
          <Box title="Ordered products">
            <DataGrid
              labels={[
                "Product",
                "Size",
                "Colour",
                "Qty",
                "Unit price",
                "Total",
              ]}
              empty="No order items recorded."
              rows={o.order_items.map((i) => ({
                id: i.id,
                cells: [
                  <div className="flex gap-3 items-center" key="photo">
                    <ItemPhoto url={i.image_url} />
                    {i.product_name_snapshot}
                  </div>,
                  i.size,
                  i.color,
                  i.quantity,
                  money(i.unit_price),
                  money(i.total_price ?? 0),
                ],
              }))}
            />
            <div className="mt-4">
              {[
                ["Subtotal", o.subtotal],
                ["Discount", -o.discount],
                ["Delivery", o.delivery_charge],
                ["Total", o.total_amount ?? 0],
              ].map(([label, n]) => (
                <div key={label} className="line justify-between">
                  <span>{label}</span>
                  <b>{money(Number(n))}</b>
                </div>
              ))}
            </div>
            <div className="line justify-between">
              <span>
                {title(o.payment_method)}{" "}
                {o.payment_method === "razorpay" && "· Test mode"}
              </span>
              <Badge value={o.payment_status} />
            </div>
          </Box>
          {area === "admin" && (
            <Box title="Payment record">
              <p>
                {o.gateway_method} {o.razorpay_order_id}
              </p>
              <p>{o.razorpay_payment_id}</p>
              {o.collected_at && <p>Collected {when(o.collected_at)}</p>}
              {o.refund_status && (
                <p>
                  Refund · {title(o.refund_status)}{" "}
                  {o.refund_amount && money(o.refund_amount)} {o.refund_id}
                </p>
              )}
              {o.payment_method === "cod" &&
                o.order_status === "delivered" &&
                o.payment_status === "pending" && (
                  <PaymentAction
                    op="collect"
                    label="Record COD collection"
                    id={o.id}
                  />
                )}
              {enabled() &&
                o.razorpay_payment_id &&
                o.payment_status === "paid" &&
                !["shipped", "delivered"].includes(o.order_status) && (
                  <PaymentAction
                    op="refund"
                    label={
                      o.refund_status
                        ? "Check or retry refund"
                        : "Request full refund"
                    }
                    id={o.id}
                  />
                )}
            </Box>
          )}
          <Box title="Delivery">
            <b>{o.customer_name || "Name unavailable"}</b>
            <p>{o.customer_phone || "No phone recorded"}</p>
            <p className="mt-3">
              {o.delivery_address || "No delivery address recorded"}
            </p>
            {o.customer_notes && (
              <p className="mt-4 whitespace-pre-line">
                Customer notes · {o.customer_notes}
              </p>
            )}
          </Box>
        </div>
        <div className="grid content-start gap-5 min-w-0">
          <Box title="Fulfilment">
            {closed ? (
              <p>This order is closed.</p>
            ) : (
              <>
                {!allowed.some((s) => s !== "cancelled") && (
                  <p>Payment review required before advancing.</p>
                )}
                <Controls
                  area={area}
                  id={o.id}
                  version={o.updated_at}
                  allowed={allowed}
                  assigned={o.assigned_to}
                  team={team}
                />
              </>
            )}
          </Box>
          <Box title="Order timeline">
            <ol>
              {timeline.map((h) => (
                <li className="line" key={h.id}>
                  <div>
                    <b>{title(h.order_status)}</b>
                    <p>{h.actor_name}</p>
                    {h.customer_cancellation_reason && (
                      <p className="whitespace-pre-wrap break-words">
                        Customer reason · {h.customer_cancellation_reason}
                      </p>
                    )}
                    <small>{when(h.created_at)} IST</small>
                  </div>
                </li>
              ))}
            </ol>
          </Box>
        </div>
      </div>
    </div>
  );
}
