"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { dismiss, place, finish } from "@/lib/checkout/actions";
import type { checkout } from "@/lib/checkout/validation";
import type { z } from "zod";
type Gateway = new (options: Record<string, unknown>) => {
  open(): void;
  on: (event: string, cb: () => void) => void;
};
function gateway() {
  return (window as Window & { Razorpay?: Gateway }).Razorpay;
}
async function load() {
  if (!gateway())
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      const timer = setTimeout(() => reject(Error()), 12000);
      script.onload = () => {
        clearTimeout(timer);
        resolve();
      };
      script.onerror = () => {
        clearTimeout(timer);
        reject(Error());
      };
      document.head.appendChild(script);
    });
  return gateway();
}
type Input = z.infer<typeof checkout>;
export default function Submit({
  token,
  quote,
  phone,
  online,
  cod,
  disabled,
}: {
  token: string;
  quote: Input["quote"];
  phone: string;
  online: boolean;
  cod: boolean;
  disabled: boolean;
}) {
  const router = useRouter(),
    [busy, set] = useState(false),
    [message, say] = useState("");
  function go(id: string, ok: boolean) {
    router.replace((ok ? "/order-success" : "/order-failed") + "?id=" + id);
    router.refresh();
  }
  return (
    <form
      id="place-order"
      className="checkout-pay"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const values = Object.fromEntries(new FormData(e.currentTarget));
        set(true);
        say("");
        try {
          const Razorpay = values.method === "razorpay" ? await load() : null;
          if (values.method === "razorpay" && !Razorpay) throw Error();
          const result = await place({ ...values, token, quote });
          if ("error" in result) {
            say(result.error);
            set(false);
            return;
          }
          const { id } = result;
          if ("success" in result) {
            go(id, result.success);
            return;
          }
          let done = false;
          const abandon = async () => {
            if (done) return;
            done = true;
            try {
              await dismiss(id);
            } catch {
              /* The reservation job still expires unpaid orders. */
            } finally {
              go(id, false);
            }
          };
          try {
            if (!Razorpay) throw Error();
            const instance = new Razorpay({
              key: result.key,
              amount: result.amount,
              currency: "INR",
              order_id: result.gateway,
              name: "ZENSO",
              description: "Menswear order · Test mode",
              timeout: 780,
              retry: { enabled: false },
              modal: { ondismiss: abandon, confirm_close: true },
              handler: async (response: unknown) => {
                if (done) return;
                done = true;
                let ok = false;
                try {
                  ok = await finish(id, response);
                } catch {
                  /* Webhook reconciliation remains authoritative. */
                } finally {
                  go(id, ok);
                }
              },
            });
            instance.on("payment.failed", abandon);
            instance.open();
          } catch {
            await abandon();
          }
        } catch {
          say("Could not connect. Check My orders before retrying.");
          set(false);
        }
      }}
    >
      <input type="hidden" name="phone" value={phone} />
      <h2>04 &nbsp; Payment</h2>
      {cod ? (
        <label>
          <input
            type="radio"
            name="method"
            value="cod"
            required
            defaultChecked
          />{" "}
          Cash on delivery
        </label>
      ) : (
        <p>Cash on delivery is unavailable.</p>
      )}
      {online && (
        <label>
          <input
            type="radio"
            name="method"
            value="razorpay"
            required
            defaultChecked={!cod}
          />{" "}
          Razorpay · Test mode{" "}
          <small>
            Choose from the payment methods enabled in Razorpay. No real payment
            will be taken.
          </small>
        </label>
      )}
      {!online && !cod && (
        <p role="status">
          Ordering is temporarily unavailable. Your bag is saved.
        </p>
      )}
      <button
        className="action"
        disabled={disabled || busy || (!online && !cod)}
      >
        {busy ? "Processing…" : "Place order"}
      </button>
      <p role="alert">{message}</p>
    </form>
  );
}
