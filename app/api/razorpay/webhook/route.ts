import {
  enabled,
  fetchPayment,
  reconcile,
  checkRefund,
} from "@/lib/checkout/gateway";
import { matchesSignature } from "@/lib/checkout/signatures";
import { paymentId, refundId } from "@/lib/checkout/validation";
export const runtime = "nodejs";
export async function POST(request: Request) {
  const reply = (status: number) => new Response(null, { status });
  if (!enabled()) return reply(503);
  const event = request.headers.get("x-razorpay-event-id");
  if (!event || event.length > 150 || !request.body) return reply(400);
  const parts: Buffer[] = [];
  let length = 0;
  const stream = request.body.getReader();
  for (;;) {
    const { value, done } = await stream.read();
    if (done) break;
    length += value.byteLength;
    if (length > 512000) {
      await stream.cancel();
      return reply(413);
    }
    parts.push(Buffer.from(value));
  }
  const raw = Buffer.concat(parts);
  if (
    !matchesSignature(
      raw,
      request.headers.get("x-razorpay-signature"),
      process.env.RAZORPAY_WEBHOOK_SECRET!,
    )
  )
    return reply(401);
  try {
    const { event: type, payload } = JSON.parse(raw.toString("utf8"));
    const key = "hook:" + event;
    if (["payment.captured", "order.paid", "payment.failed"].includes(type)) {
      const id = paymentId.parse(payload.payment.entity.id);
      const state = await reconcile(await fetchPayment(id), key);
      if (state === "pending") return reply(503);
    } else if (
      ["refund.created", "refund.processed", "refund.failed"].includes(type)
    ) {
      await checkRefund(refundId.parse(payload.refund.entity.id), key);
    }
    return reply(204);
  } catch {
    return reply(503);
  }
}
