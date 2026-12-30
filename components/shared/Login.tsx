"use client";
import { useState } from "react";
import { Button, Wordmark } from "@/components/ui/Controls";
import { Eye, EyeOff } from "lucide-react";
import type { Role } from "@/types";
export default function Login({ role }: { role: Role }) {
  const [visible, toggle] = useState(false),
    [message, setMessage] = useState("");
  const shopper = role === "customer";
  return (
    <main className={"login " + role}>
      <form
        autoComplete="off"
        onSubmit={(event) => {
          event.preventDefault();
          event.currentTarget.reset();
          setMessage(
            "Sign-in is unavailable in this preview. No credentials were sent.",
          );
        }}
      >
        {!shopper && <Wordmark />}
        <h1>
          {shopper
            ? "My account"
            : role === "admin"
              ? "Admin sign in"
              : "Staff sign in"}
        </h1>
        <p>Form preview only. Use sample details.</p>
        <label>
          {shopper ? "Email or mobile number" : "Work email"}
          <input
            required
            type={shopper ? "text" : "email"}
            pattern={
              shopper
                ? String.raw`(?:[^\s@]+@[^\s@]+\.[^\s@]+|\+?[0-9]{10,15})`
                : undefined
            }
            title="Enter a valid email or 10–15 digit mobile number"
            placeholder="name@example.com"
          />
        </label>
        <div className="relative">
          <label>
            Password
            <input
              type={visible ? "text" : "password"}
              required
              minLength={8}
              placeholder="At least 8 characters"
              autoComplete="new-password"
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
        <Button type="submit">Sign in</Button>
        <p role="status">{message}</p>
      </form>
    </main>
  );
}
