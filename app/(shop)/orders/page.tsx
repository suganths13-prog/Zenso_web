import Link from "next/link";
import { checkRole } from "@/lib/auth/check-role";
import { createClient } from "@/lib/supabase/server";
import { pages } from "@/lib/catalog/read";
import { money } from "@/lib/catalog/schema";
import { canCustomerCancel, when, title } from "@/lib/orders/workflow";
import { Action } from "@/components/ui/Controls";
import { Badge } from "@/components/shared/Orders";
import CancelOrder from "@/components/orders/CancelOrder";

export default async function Orders() {
  const user = await checkRole("customer", "orders");
  const db = await createClient();
  const orders = await pages((a, b) =>
    db
      .from("orders")
      .select(
        "id,order_number,created_at,updated_at,order_status,payment_status,total_amount,customer_cancellation_reason,order_items(product_name_snapshot,quantity,size,color)",
      )
      .eq("customer_id", user.id)
      .order("created_at", { ascending: false })
      .order("id")
      .range(a, b),
  );
  return (
    <section className="edit mx-auto max-w-5xl">
      <h1>My orders</h1>
      <div className="catalog fulfillment grid gap-5 mt-6">
        {!orders.length && (
          <div className="box">
            <p className="mb-5">You haven’t placed any orders yet.</p>
            <Action href="/products">Explore products</Action>
          </div>
        )}
        {orders.map((o) => (
          <article
            key={o.id}
            className="box grid gap-4 justify-items-start min-w-0"
          >
            <div className="w-full flex flex-wrap items-center justify-between gap-3">
              <Link className="underline" href={"/account/orders/" + o.id}>
                {o.order_number} · View details
              </Link>
              <Badge value={o.order_status} />
            </div>
            <small>
              {when(o.created_at)} IST · Payment {title(o.payment_status)}
            </small>
            <ul>
              {o.order_items.map((item, i) => (
                <li key={i}>
                  {item.quantity} ×{" "}
                  {[item.product_name_snapshot, item.size, item.color]
                    .filter(Boolean)
                    .join(" · ")}
                </li>
              ))}
            </ul>
            {o.total_amount != null && (
              <strong>Total {money(o.total_amount)}</strong>
            )}
            {o.customer_cancellation_reason && (
              <p
                role="status"
                className="whitespace-pre-wrap break-words w-full"
              >
                Order cancelled. Your reason · {o.customer_cancellation_reason}
              </p>
            )}
            {canCustomerCancel(o) ? (
              <CancelOrder
                id={o.id}
                version={o.updated_at}
                number={o.order_number}
              />
            ) : ["pending", "confirmed"].includes(o.order_status) ? (
              <p>
                Contact support for a refund before cancelling this paid order.
              </p>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}
