import "server-only";
import { createClient } from "@supabase/supabase-js";
import { config } from "@/lib/supabase/config";
import type { Database, Json } from "@/types/database.types";
import {
  testKey,
  paymentId,
  payment,
  refund,
  refundId,
  paymentState,
  gatewayId,
} from "./validation";
import { z } from "zod";
export function enabled() {
  const env = process.env;
  return Boolean(
    testKey(env.RAZORPAY_KEY_ID) &&
    env.RAZORPAY_KEY_SECRET &&
    env.RAZORPAY_WEBHOOK_SECRET &&
    env.SUPABASE_SERVICE_ROLE_KEY,
  );
}
export function backend() {
  if (!enabled()) throw Error("Test gateway unavailable");
  return createClient<Database>(
    config().url,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
}
async function gateway(path: string, body?: object, key?: string) {
  if (!enabled()) throw Error("Test gateway unavailable");
  const auth = Buffer.from(
    process.env.RAZORPAY_KEY_ID + ":" + process.env.RAZORPAY_KEY_SECRET,
  ).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Basic " + auth,
      "Content-Type": "application/json",
      ...(key ? { "X-Refund-Idempotency": key } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw Error("Gateway unavailable");
  return res.json();
}
export async function change(
  target: string,
  action: string,
  event_key: string,
  details: Json = {},
) {
  const { data, error } = await backend().rpc("gateway_change", {
    target,
    action,
    event_key,
    details,
  });
  if (error) throw Error("Payment update unavailable");
  return data;
}
export async function startGateway(id: string, amount: number) {
  if (!(await change(id, "claim", "claim:" + id))) return null;
  try {
    const order = z
      .object({
        id: gatewayId,
        amount: z.literal(amount),
        currency: z.literal("INR"),
        status: z.literal("created"),
      })
      .parse(await gateway("orders", { receipt: id, amount, currency: "INR" }));
    await change(id, "bind", "bind:" + id, { gateway: order.id });
    return order.id;
  } catch {
    await change(id, "abort", "setup:" + id);
    throw Error("Could not prepare payment");
  }
}
export async function fetchPayment(id: string) {
  const p = payment.parse(await gateway("payments/" + paymentId.parse(id)));
  if (p.id !== id) throw Error("Payment mismatch");
  return p;
}
export async function reconcile(
  p: z.infer<typeof payment>,
  key: string,
  localId?: string,
) {
  const { data: o, error } = await backend()
    .from("orders")
    .select("id,total_amount,razorpay_order_id")
    .eq("razorpay_order_id", p.order_id)
    .maybeSingle();
  if (error || !o || !o.total_amount || (localId && o.id !== localId))
    throw Error("Unknown order");
  const state = paymentState(
    p,
    o.razorpay_order_id!,
    Math.round(o.total_amount * 100),
  );
  if (state !== "pending")
    await change(o.id, state, key, {
      gateway: p.order_id,
      payment: p.id,
      amount: p.amount,
      channel: p.method ?? "online",
    });
  return state;
}
export async function applyRefund(value: unknown, key: string) {
  const r = refund.parse(value);
  const { data: o } = await backend()
    .from("orders")
    .select("id,razorpay_order_id,total_amount")
    .eq("razorpay_payment_id", r.payment_id)
    .single();
  if (!o || !o.total_amount || r.amount !== Math.round(o.total_amount * 100))
    throw Error("Unknown refund");
  await change(o.id, r.status === "failed" ? "refund_failed" : r.status, key, {
    gateway: o.razorpay_order_id,
    payment: r.payment_id,
    amount: r.amount,
    refund: r.id,
  });
}
export async function checkRefund(id: string, key: string) {
  const r = refund.parse(await gateway("refunds/" + refundId.parse(id)));
  if (r.id !== id) throw Error("Refund mismatch");
  await applyRefund(r, key);
}
export async function requestRefund(id: string, actor: string) {
  const { data: o } = await backend()
    .from("orders")
    .select(
      "payment_status,razorpay_order_id,razorpay_payment_id,total_amount,refund_status,refund_id,order_status",
    )
    .eq("id", id)
    .single();
  if (
    !o ||
    o.payment_status !== "paid" ||
    !o.total_amount ||
    !o.razorpay_order_id
  )
    throw Error("Refund unavailable");
  if (o.refund_id && o.refund_status === "pending")
    return checkRefund(o.refund_id, "poll:" + crypto.randomUUID());
  const pid = paymentId.parse(o.razorpay_payment_id),
    amount = Math.round(o.total_amount * 100);
  const attempt = o.refund_id ?? id;
  if (
    o.refund_status !== "requested" &&
    !(await change(id, "request", "request:" + attempt, {
      actor,
      gateway: o.razorpay_order_id,
      payment: pid,
      amount,
    }))
  )
    return;
  // Retry ambiguous responses with the same Razorpay idempotency key.
  const r = refund.parse(
    await gateway(
      "payments/" + pid + "/refund",
      { amount, speed: "normal" },
      attempt,
    ),
  );
  if (r.payment_id !== pid || r.amount !== amount)
    throw Error("Refund mismatch");
  await applyRefund(r, "refund-api:" + r.id + ":" + r.status);
}
