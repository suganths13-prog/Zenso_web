import { mergeGuest } from "@/lib/shop/guest";
import { returnPath } from "@/lib/shop/basket";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { identify } from "@/lib/auth/get-user";
import { home } from "@/lib/utils/access";
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const code = query.get("code");
  const go = (path: string) =>
    NextResponse.redirect(
      new URL(path, process.env.APP_URL || "http://localhost:3000"),
      {
        headers: {
          "Cache-Control": "private, no-store",
          "Referrer-Policy": "no-referrer",
        },
      },
    );
  if (!code || code.length > 2048) return go("/login?reason=expired");
  try {
    const client = await createClient(true);
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (error) return go("/login?reason=expired");
    const { profile } = await identify(client);
    if (!profile) {
      await client.auth.signOut({ scope: "local" });
      return go("/login?reason=inactive");
    }
    if (profile.role === "customer" && query.get("flow") !== "recovery") {
      await mergeGuest(client);
      return go(returnPath(query.get("next")));
    }
    return go(
      query.get("flow") === "recovery" ? "/reset-password" : home(profile.role),
    );
  } catch {
    return go("/login?reason=network");
  }
}
