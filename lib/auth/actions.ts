"use server";
import { mergeGuest } from "@/lib/shop/guest";
import { returnPath } from "@/lib/shop/basket";
import { z } from "zod";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { identify } from "./get-user";
import { checkRole } from "./check-role";
import { home, loginUrl, mayAccess, type Area } from "@/lib/utils/access";
const email = z.email().max(254);
const password = z.string().min(8).max(128);
const verify =
  "Check your email for a confirmation link. If already registered, sign in or reset your password.";
const unavailable = "Could not reach the service. Please try again.";
function message(e: { code?: string; status?: number; name?: string }) {
  if (e.status === 429)
    return "Too many attempts. Please wait before trying again.";
  if (e.name === "AuthRetryableFetchError" || e.status === 0)
    return unavailable;
  switch (e.code) {
    case "email_not_confirmed":
      return "Confirm your email before signing in.";
    case "invalid_credentials":
      return "Incorrect email or password.";
    case "user_already_exists":
    case "email_exists":
      return verify;
    case "weak_password":
      return "Choose a stronger password.";
    case "same_password":
      return "Choose a different password.";
    case "over_email_send_rate_limit":
      return "Please wait before requesting another email.";
    default:
      return "Unable to complete this request. Check your details and try again.";
  }
}
function callback(recovery = false) {
  const origin = new URL(process.env.APP_URL || "http://localhost:3000");
  if (
    origin.protocol !== "https:" &&
    !["localhost", "127.0.0.1"].includes(origin.hostname)
  )
    throw Error("Invalid APP_URL");
  return origin.origin + "/auth/callback" + (recovery ? "?flow=recovery" : "");
}
export async function authenticate(
  mode: string,
  _state: string,
  form: FormData,
) {
  if (process.env.ZENSO_DEMO_PORT)
    return "Account access is disabled in demo mode.";
  const parsed = z
    .enum(["customer", "admin", "staff", "register", "forgot", "reset"])
    .safeParse(mode);
  if (!parsed.success) return "Invalid request.";
  const data = Object.fromEntries(form);
  const address = email.safeParse(String(data.email ?? "").trim());
  const secret = (
    mode === "customer" || mode === "admin" || mode === "staff"
      ? z.string().min(1).max(256)
      : password
  ).safeParse(data.password);
  if (mode !== "reset" && !address.success)
    return "Enter a valid email address.";
  if (mode !== "forgot" && !secret.success)
    return "Enter a password of 8–128 characters.";
  let destination = "";
  try {
    const client = await createClient(true);
    if (mode === "forgot") {
      const { error } = await client.auth.resetPasswordForEmail(address.data!, {
        redirectTo: callback(true),
      });
      return error
        ? message(error)
        : "If the account exists, a reset link will arrive by email.";
    }
    if (mode === "register") {
      const name = z.string().trim().min(1).max(120).safeParse(data.full_name);
      if (!name.success) return "Enter your full name.";
      const { error } = await client.auth.signUp({
        email: address.data!,
        password: secret.data!,
        options: {
          emailRedirectTo:
            callback() + "?next=" + encodeURIComponent(returnPath(data.next)),
          data: { full_name: name.data },
        },
      });
      return error ? message(error) : verify;
    }
    if (mode === "reset") {
      const identity = await identify(client);
      if (!identity.profile)
        return "Request a new reset link or contact support.";
      const { error } = await client.auth.updateUser({
        password: secret.data!,
      });
      if (error) return message(error);
      await client.auth.signOut({ scope: "local" });
      destination = "/login?reason=updated";
    } else {
      const { error } = await client.auth.signInWithPassword({
        email: address.data!,
        password: secret.data!,
      });
      if (error) return message(error);
      const identity = await identify(client);
      if (
        !identity.profile ||
        !mayAccess(identity.profile.role, mode as Area)
      ) {
        await client.auth.signOut({ scope: "local" });
        if (identity.error === "inactive")
          return "Account inactive or unavailable. Contact support.";
        if (identity.error === "database" || identity.error === "network")
          return unavailable;
        return "This account cannot access this area. Use the correct sign-in page.";
      }
      if (identity.profile.role === "customer") {
        await mergeGuest(client);
        destination = returnPath(data.next);
      } else destination = home(identity.profile.role);
    }
  } catch {
    return unavailable;
  }
  revalidatePath("/", "layout");
  redirect(destination);
}
export async function logout(area: Area) {
  let failed = false;
  try {
    const { error } = await (
      await createClient(true)
    ).auth.signOut({ scope: "local" });
    failed = !!error;
  } catch {
    failed = true;
  }
  const jar = await cookies();
  const project = new URL(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://missing.invalid",
  ).hostname.split(".")[0];
  for (const c of jar.getAll())
    if (c.name.startsWith("sb-" + project + "-auth-token")) jar.delete(c.name);
  revalidatePath("/", "layout");
  redirect(loginUrl(area) + (failed ? "?reason=local" : ""));
}
export async function editName(
  area: "customer" | "staff",
  _: string,
  form: FormData,
) {
  const user = await checkRole(area === "staff" ? "staff" : "customer");
  const name = z
    .string()
    .trim()
    .min(1)
    .max(120)
    .safeParse(form.get("full_name"));
  if (!name.success) return "Enter a valid name.";
  try {
    const { error } = await (
      await createClient(true)
    )
      .from("profiles")
      .update({ full_name: name.data })
      .eq("id", user.id)
      .select("id")
      .single();
    if (error) return "Unable to save your name.";
    revalidatePath(area === "staff" ? "/staff" : "/account", "layout");
    return "Name saved.";
  } catch {
    return unavailable;
  }
}
export async function manageAccount(_: string, form: FormData) {
  const actor = await checkRole("admin", "staff");
  const result = z
    .object({
      target: z.uuid(),
      desired: z.enum(["admin", "customer", "staff"]),
      enabled: z.enum(["true", "false"]),
      employee: z.string().trim().max(40),
    })
    .safeParse(Object.fromEntries(form));
  if (!result.success) return "Check the user ID and account details.";
  const { target, desired, enabled, employee } = result.data;
  if (desired === "admin" && actor.role !== "super_admin")
    return "Super admin access required.";
  try {
    const { error } = await (
      await createClient(true)
    ).rpc("manage_account", {
      target,
      desired,
      enabled: enabled === "true",
      employee,
    });
    if (error)
      return error.code === "23505"
        ? "Employee code already used."
        : "Change denied. Check permissions, verification and employee code.";
    revalidatePath("/admin/staff");
    return "Account updated.";
  } catch {
    return unavailable;
  }
}
