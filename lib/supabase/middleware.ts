import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { config } from "./config";
import type { Database } from "@/types/database.types";
export async function refreshSession(request: NextRequest) {
  const { url, key } = config();
  let response = NextResponse.next({ request });
  const client = createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(batch, headers) {
        for (const { name, value } of batch) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const [k, v] of Object.entries(headers ?? {}))
          response.headers.set(k, v);
        for (const { name, value, options } of batch)
          response.cookies.set(name, value, options);
      },
    },
  });
  const { data, error } = await client.auth.getClaims();
  return { response, claims: error ? null : data?.claims };
}
