import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { config } from "./config";
import type { Database } from "@/types/database.types";
// Use writable in a route handler or server action. Proxy will refresh read-only requests.
export async function createClient(writable = false) {
  const jar = await cookies();
  const { url, key } = config();
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(batch) {
        if (writable)
          for (const { name, value, options } of batch)
            jar.set(name, value, options);
      },
    },
  });
}
