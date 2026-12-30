import { createHmac, timingSafeEqual } from "node:crypto";
export function matchesSignature(
  body: string | Buffer,
  signature: string | null,
  secret: string,
) {
  if (!secret || !signature || !/^[0-9a-f]{64}$/i.test(signature)) return false;
  const digest = createHmac("sha256", secret).update(body).digest();
  return timingSafeEqual(digest, Buffer.from(signature, "hex"));
}
