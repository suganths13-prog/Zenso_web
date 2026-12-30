"use client";
import { useActionState, useState } from "react";
import { Button, Wordmark } from "@/components/ui/Controls";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { authenticate } from "@/lib/auth/actions";
import type { Area } from "@/lib/utils/access";
const reasons: Record<string, string> = {
  inactive: "Account inactive or unavailable. Contact support.",
  session: "Please sign in to continue.",
  verify: "Confirm your email before signing in.",
  expired: "Link expired or invalid. Request a fresh link in this browser.",
  denied: "Your account does not have permission for this area.",
  network: "Connection unavailable. Please try again.",
  database: "Could not load your profile. Please try again.",
  updated: "Password updated. Sign in with your new password.",
  local:
    "Signed out on this device. Remote session revocation could not be confirmed.",
};
export default function Login({
  role,
  reason = "",
  next = "/account",
}: {
  role: Area | "register" | "forgot" | "reset";
  reason?: string;
  next?: string;
}) {
  const [visible, toggle] = useState(false);
  const [message, submit, pending] = useActionState(
    authenticate.bind(null, role),
    "",
  );
  const staff = role === "staff" || role === "admin",
    fresh = role === "register" || role === "reset";
  const title = {
    customer: "My account",
    staff: "Staff sign in",
    admin: "Admin sign in",
    register: "Create account",
    forgot: "Reset password",
    reset: "New password",
  }[role];
  return (
    <div className={"login " + (staff ? role : "customer")}>
      <form action={submit}>
        {!staff && <input type="hidden" name="next" value={next} />}
        {staff && <Wordmark />}
        <h1>{title}</h1>
        {reason && Object.hasOwn(reasons, reason) && <p>{reasons[reason]}</p>}
        {role === "register" && (
          <label>
            Full name
            <input
              required
              name="full_name"
              maxLength={120}
              autoComplete="name"
            />
          </label>
        )}
        {role !== "reset" && (
          <label>
            {staff ? "Work email" : "Email address"}
            <input
              name="email"
              required
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
            />
          </label>
        )}
        {role !== "forgot" && (
          <div className="relative">
            <label>
              Password
              <input
                name="password"
                type={visible ? "text" : "password"}
                required
                minLength={fresh ? 8 : 1}
                maxLength={fresh ? 128 : 256}
                placeholder={
                  fresh ? "At least 8 characters" : "Enter your password"
                }
                autoComplete={fresh ? "new-password" : "current-password"}
              />
            </label>
            <button
              className="absolute right-4 bottom-4"
              type="button"
              aria-label={visible ? "Hide password" : "Show password"}
              onClick={() => toggle(!visible)}
            >
              {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        )}
        <Button type="submit" disabled={pending}>
          {pending
            ? "Please wait…"
            : role === "register"
              ? "Create account"
              : role === "forgot"
                ? "Email reset link"
                : role === "reset"
                  ? "Save password"
                  : "Sign in"}
        </Button>
        <p role="status">{message}</p>
        <div className="flex flex-wrap gap-4 justify-between text-sm text-cherry mt-5">
          {role === "customer" && (
            <Link href={"/register?next=" + encodeURIComponent(next)}>
              Create account
            </Link>
          )}
          {staff || role === "customer" ? (
            <Link href="/forgot-password">Forgot password?</Link>
          ) : (
            <Link href={"/login?next=" + encodeURIComponent(next)}>
              Back to sign in
            </Link>
          )}
        </div>
      </form>
    </div>
  );
}
