import { z } from "zod";
export const mobile = z
  .string()
  .trim()
  .regex(/^(?:\+?91)?[6-9]\d{9}$/)
  .transform((v) => v.slice(-10));
export const pin = z.string().regex(/^[1-9]\d{5}$/);
export const checkout = z.object({
  token: z.uuid(),
  destination: z.uuid(),
  phone: mobile,
  instructions: z.string().trim().max(500),
  method: z.enum(["cod", "razorpay"]),
  quote: z.object({
    fee: z.int().nonnegative(),
    lines: z
      .array(
        z.tuple([z.uuid(), z.int().positive().max(999), z.int().nonnegative()]),
      )
      .min(1)
      .max(999),
  }),
});
export const settings = z.object({
  cod: z.boolean(),
  delivery: z.number().min(0).max(100000).multipleOf(0.01),
});
export const paymentId = z.string().regex(/^pay_[a-zA-Z0-9]{1,64}$/);
export const gatewayId = z.string().regex(/^order_[a-zA-Z0-9]{1,64}$/);
export const refundId = z.string().regex(/^rfnd_[a-zA-Z0-9]{1,64}$/);
export const payment = z.object({
  id: paymentId,
  order_id: gatewayId,
  status: z.string(),
  currency: z.literal("INR"),
  captured: z.boolean().nullish(),
  method: z.string().max(50).nullish(),
  amount: z.int().positive(),
});
export const refund = z.object({
  id: refundId,
  payment_id: paymentId,
  status: z.enum(["pending", "processed", "failed"]),
  amount: z.int().positive(),
  currency: z.literal("INR"),
});
export const testKey = (id?: string) =>
  !!id && /^rzp_test_[a-zA-Z0-9]+$/.test(id);
export function paymentState(
  p: z.infer<typeof payment>,
  order: string,
  amount: number,
) {
  if (p.order_id !== order || p.amount !== amount || p.currency !== "INR")
    throw Error("Mismatch");
  if (p.status === "captured" && p.captured === true) return "captured";
  if (p.status === "failed") return "failed";
  return "pending";
}
