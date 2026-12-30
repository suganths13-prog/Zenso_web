// Read-only. Never print environment values, request headers or database rows.
import env from "@next/env";
import { createClient } from "@supabase/supabase-js";
env.loadEnvConfig(process.cwd(), true);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const key =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY?.trim();
function stop(reason) {
  console.error(reason);
  process.exit(1);
}
if (!url || !key)
  stop(
    "Missing project URL or public key. Check .env.local next to package.json.",
  );
if (url.replace(/\/$/, "") !== "https://swkarnzsckginsnyhjum.supabase.co")
  stop("Project URL differs from ZENSO. Check NEXT_PUBLIC_SUPABASE_URL.");
if (!/^sb_publishable_[\w-]+$/.test(key)) {
  let role;
  try {
    role = JSON.parse(Buffer.from(key.split(".")[1], "base64url")).role;
  } catch {}
  if (role !== "anon")
    stop(
      "Use a publishable or legacy anon key from ZENSO. Remove any private key from public variables.",
    );
}
const db = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
  global: {
    fetch: async (input, options) => {
      try {
        return await fetch(input, {
          ...options,
          signal: AbortSignal.timeout(15000),
        });
      } catch (e) {
        const code = e.cause?.code ?? e.name;
        stop(
          "Network failure " +
            (/^[A-Za-z_0-9]{1,45}$/.test(code) ? code : "unknown") +
            ". Check DNS, connection and firewall.",
        );
      }
    },
  },
});
await Promise.all(
  [
    [
      "Categories",
      db.from("categories").select("*").order("display_order").order("id"),
    ],
    [
      "Products",
      db
        .from("products")
        .select(
          "*, product_images(*), product_variants(*), product_3d_assets(*)",
        )
        .order("created_at", { ascending: false })
        .order("id"),
    ],
  ].map(async ([label, query]) => {
    const { data, error, status } = await query.range(0, 249);
    if (error || !data) {
      process.exitCode = 1;
      const code = /^(PGRST\d+|[0-9A-Z]{5})$/.test(error?.code)
        ? error.code
        : "";
      console.error(
        label,
        "HTTP",
        status,
        code,
        status === 401
          ? "Check the publishable key for this project."
          : status === 403
            ? "Access denied. Check API permissions."
            : "Request failed.",
      );
    } else console.log(label, "HTTP", status, "First page rows", data.length);
  }),
);
