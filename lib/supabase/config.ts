export function config() {
  const demo = process.env.ZENSO_DEMO_PORT;
  if (demo && /^\d{1,5}$/.test(demo))
    return { url: "http://127.0.0.1:" + demo, key: "local-read-only-demo" };
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY?.trim();
  if (!url || !key)
    throw new Error("Add Supabase URL and anonymous key in .env.local");
  return { url, key };
}
