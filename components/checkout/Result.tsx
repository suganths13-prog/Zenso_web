import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { checkRole } from "@/lib/auth/check-role";
import { createClient } from "@/lib/supabase/server";
import { money } from "@/lib/catalog/schema";
import { title, when } from "@/lib/orders/workflow";
import { Action } from "@/components/ui/Controls";
export default async function Result({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  if (!id || !z.uuid().safeParse(id).success) notFound();
  const user = await checkRole("customer", "orders", "/account/orders/" + id);
  const { data: o, error } = await (
    await createClient()
  )
    .from("orders")
    .select(
      "id,order_number,created_at,customer_name,customer_email,checkout_phone,delivery_address,payment_status,payment_method,order_status,total_amount,refund_status,order_items(id,product_name_snapshot,size,color,quantity,total_price)",
    )
    .eq("customer_id", user.id)
    .eq("id", id)
    .maybeSingle();
  if (error) throw Error("Order unavailable");
  if (!o) notFound();
  const cod = o.payment_method === "cod",
    cancelled = o.order_status === "cancelled";
  const heading = cancelled
    ? "Order cancelled"
    : o.payment_status === "paid"
      ? "Payment verified"
      : cod
        ? "Order placed"
        : o.payment_status === "pending"
          ? "Checking payment"
          : "Payment unsuccessful";
  return (
    <section className="edit order-detail mx-auto max-w-3xl">
      <h1>{heading}</h1>
      <strong>
        {o.order_number} · {when(o.created_at)}
      </strong>
      <p>
        {cod ? "Cash on delivery" : "Razorpay · Test mode"} ·{" "}
        {title(o.payment_status)}
      </p>
      {cod && !cancelled && o.payment_status === "pending" && (
        <p>Payment is pending. Pay when your order arrives.</p>
      )}
      {!cod && !cancelled && o.payment_status === "pending" && (
        <p>
          Waiting for confirmation. Do not pay again. Check the order status for
          updates.
        </p>
      )}
      {o.refund_status && <p>Refund · {title(o.refund_status)}</p>}
      <p>
        {o.customer_name} · {o.customer_email} · {o.checkout_phone}
      </p>
      <p>{o.delivery_address}</p>
      {o.order_items.map((i) => (
        <div key={i.id} className="line">
          <span>
            {i.product_name_snapshot} · {i.size} / {i.color} × {i.quantity}
          </span>
          <b>{money(i.total_price ?? 0)}</b>
        </div>
      ))}
      <div className="line">
        Total <b>{money(o.total_amount ?? 0)}</b>
      </div>
      {!cancelled && <p>Delivery dates are not available yet.</p>}
      <Link className="underline" href={"/account/orders/" + o.id}>
        Track this order
      </Link>
      <div className="flex gap-6 items-center flex-wrap">
        <Action href="/account/orders">View my orders</Action>
        <Link href="/products">Continue shopping</Link>
      </div>
    </section>
  );
}
