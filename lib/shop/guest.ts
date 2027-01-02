import "server-only";
import { cookies } from "next/headers";
import { encodeGuest, parseGuest, type Line } from "./basket";
import type { createClient } from "@/lib/supabase/server";
const name = process.env.ZENSO_DEMO_PORT ? "zenso-demo-bag" : "zenso-bag";
export async function guest() {
  return parseGuest((await cookies()).get(name)?.value);
}
export async function saveGuest(items: Line[]) {
  const jar = await cookies();
  if (!items.length) {
    jar.delete(name);
    return;
  }
  jar.set(name, encodeGuest(items), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.ZENSO_DEMO_PORT
      ? false
      : (process.env.APP_URL?.startsWith("https://") ?? false),
    path: "/",
    maxAge: 2592000,
  });
}
export async function mergeGuest(db: Awaited<ReturnType<typeof createClient>>) {
  const lines = await guest();
  if (!lines.length) return;
  try {
    const { error, data } = await db.rpc("edit_customer_bag", {
      operation: "merge",
      lines,
    });
    if (error) return;
    await saveGuest([]);
    if (data)
      (await cookies()).set("zenso-adjusted", "1", {
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        maxAge: 90,
      });
  } catch {
    /* Keep guest IDs to retry from the cart. */
  }
}
