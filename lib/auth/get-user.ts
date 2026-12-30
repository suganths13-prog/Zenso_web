import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
export async function identify(
  client: Awaited<ReturnType<typeof createClient>>,
) {
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error || !user)
    return {
      error:
        error?.status === 0 || error?.name === "AuthRetryableFetchError"
          ? "network"
          : "session",
    } as const;
  if (!user.email_confirmed_at) return { error: "verify" } as const;
  const result = await client
    .from("profiles")
    .select("id,email,full_name,role,is_active,email_verified,avatar_url")
    .eq("id", user.id)
    .maybeSingle();
  if (result.error) return { error: "database" } as const;
  if (!result.data?.is_active || !result.data.email_verified)
    return { error: "inactive" } as const;
  return { profile: result.data } as const;
}
export const getUser = cache(async () => {
  try {
    return await identify(await createClient());
  } catch {
    return { error: "network" } as const;
  }
});
