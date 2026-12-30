"use client";
import { useActionState } from "react";
import { managePayment } from "@/lib/checkout/actions";
export function Configuration({
  cod,
  delivery,
  online,
}: {
  cod: boolean;
  delivery: number;
  online: boolean;
}) {
  const [message, action, busy] = useActionState(managePayment, "");
  return (
    <details className="box mb-6">
      <summary className="cursor-pointer font-semibold">
        Checkout settings
      </summary>
      <form action={action} className="plain">
        <input type="hidden" name="operation" value="configure" />
        <label>
          <input
            style={{ display: "inline", width: "auto" }}
            type="checkbox"
            name="cod"
            defaultChecked={cod}
          />{" "}
          Enable cash on delivery
        </label>
        <label>
          Flat delivery charge (₹)
          <input
            name="delivery"
            type="number"
            step="0.01"
            min={0}
            max={100000}
            required
            defaultValue={delivery}
          />
        </label>
        <p>
          {online
            ? "Razorpay test mode configured"
            : "Online payments disabled · test configuration required"}
        </p>
        <button className="action mt-4" disabled={busy}>
          Save checkout settings
        </button>
        <p role="status">{message}</p>
      </form>
    </details>
  );
}
export function PaymentAction({
  id,
  op,
  label,
}: {
  id: string;
  op: "collect" | "refund";
  label: string;
}) {
  const [message, action, busy] = useActionState(managePayment, "");
  return (
    <form
      className="plain"
      action={action}
      onSubmit={(e) => {
        if (
          !confirm(
            op === "collect"
              ? "Confirm that you collected the full COD amount?"
              : "Request or reconcile the full test refund? Confirmation cancels eligible orders.",
          )
        )
          e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="operation" value={op} />
      <button className="action" disabled={busy}>
        {label}
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
