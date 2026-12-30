import { checkRole } from "@/lib/auth/check-role";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { notFound } from "next/navigation";
import Link from "next/link";
import { money } from "@/lib/catalog/schema";
import { title, when, canCustomerCancel } from "@/lib/orders/workflow";
import CancelOrder from "@/components/orders/CancelOrder";
export default async function Order({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const user = await checkRole("customer", "orders", "/account/orders/" + id);
  const { data: o, error } = await (
    await createClient()
  )
    .from("orders")
    .select(
      "id,order_number,created_at,updated_at,order_status,payment_status,payment_method,refund_status,refund_amount,customer_cancellation_reason,delivery_address,subtotal,discount,delivery_charge,total_amount,order_items(id,product_name_snapshot,quantity,size,color,unit_price,total_price)",
    )
    .eq("id", id)
    .eq("customer_id", user.id)
    .maybeSingle();
  if (error) throw Error("Order unavailable");
  if (!o) notFound();
  const { data: events, error: eventError } = await (
    await createClient()
  ).rpc("my_order_events", { target: id });
  if (eventError) throw Error("Order events unavailable");
  return (
    <section className="order-detail">
      <Link href="/account/orders">← Order history</Link>
      <h1>{o.order_number}</h1>
      <p>
        {when(o.created_at)} · {title(o.order_status)}
      </p>
      {o.order_items.map((i) => (
        <div className="line" key={i.id}>
          <div>
            <b>{i.product_name_snapshot}</b>
            <p>
              {i.size} · {i.color} · {i.quantity} × {money(i.unit_price)}
            </p>
          </div>
          {money(i.total_price ?? 0)}
        </div>
      ))}
      {Object.entries({
        Subtotal: o.subtotal,
        Discount: -o.discount,
        Delivery: o.delivery_charge,
        Total: o.total_amount,
      }).map(([label, amount]) => (
        <div className="line" key={label}>
          {label}
          <strong>{money(amount ?? 0)}</strong>
        </div>
      ))}
      <p>
        {title(o.payment_method)} · {title(o.payment_status)}
      </p>
      <p>{o.delivery_address}</p>
      {o.refund_status && (
        <p>
          Refund · {title(o.refund_status)}{" "}
          {o.refund_amount && money(o.refund_amount)}
        </p>
      )}
      <h2>Order status</h2>
      <ol>
        {events.map((h) => (
          <li key={h.order_status}>
            {title(h.order_status)} · {when(h.created_at)}
          </li>
        ))}
      </ol>
      {o.customer_cancellation_reason && (
        <p>Cancellation reason · {o.customer_cancellation_reason}</p>
      )}
      {canCustomerCancel(o) && (
        <CancelOrder id={id} number={o.order_number} version={o.updated_at} />
      )}
    </section>
  );
}
