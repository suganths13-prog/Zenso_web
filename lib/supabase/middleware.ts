import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { config } from "./config";
// Part 2 helper for Next 16 proxy.ts. No proxy is active in the demo.
export async function refreshSession(request: NextRequest) {
  const { url, key } = config();
  let response = NextResponse.next({ request });
  const client = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(batch) {
        for (const { name, value } of batch) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of batch)
          response.cookies.set(name, value, options);
      },
    },
  });
  const { data, error } = await client.auth.getClaims();
  return { response, claims: error ? null : data?.claims };
}
