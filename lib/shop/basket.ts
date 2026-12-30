import { z } from "zod";
import type { Item } from "../catalog/read";
export const quantity = z.int().min(1).max(999);
export const line = z.object({ variant: z.uuid(), quantity });
export type Line = z.infer<typeof line>;
export function parseGuest(value?: string): Line[] {
  if (!value || value.length > 2000) return [];
  const data = z
    .array(line)
    .max(40)
    .safeParse(
      value.split(",").map((s) => {
        const [variant, q] = s.split(":");
        return { variant, quantity: Number(q) };
      }),
    );
  if (
    !data.success ||
    new Set(data.data.map((i) => i.variant)).size !== data.data.length
  )
    return [];
  return data.data;
}
export function encodeGuest(items: Line[]) {
  return items.map((i) => i.variant + ":" + i.quantity).join(",");
}
export function resolveLine(products: Item[], item: Line) {
  const product = products.find(
    (p) =>
      p.is_active &&
      p.variants.some((v) => v.id === item.variant && v.is_active),
  );
  const variant = product?.variants.find((v) => v.id === item.variant);
  if (!product || !variant) return null;
  const adjustment = Math.round(variant.price_adjustment * 100);
  const full = Math.round(product.base_price * 100) + adjustment;
  const net =
    Math.round((product.sale_price ?? product.base_price) * 100) + adjustment;
  const limit = Math.min(999, variant.stock_quantity);
  return {
    product,
    variant,
    limit,
    valid: net >= 0 && item.quantity > 0 && item.quantity <= limit,
    full: full * item.quantity,
    net: net * item.quantity,
  };
}
export function returnPath(v: unknown) {
  return typeof v === "string" &&
    /^\/(?:checkout|cart|wishlist|orders|account(?:\/(?:profile|addresses|wishlist|orders(?:\/[a-f0-9-]{36})?))?|products\/[a-z0-9-]+)$/.test(
      v,
    )
    ? v
    : "/account";
}
