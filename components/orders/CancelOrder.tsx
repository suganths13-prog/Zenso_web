"use client";
import { useState, useTransition } from "react";
import { cancelOrder } from "@/lib/orders/actions";

export default function CancelOrder({
  id,
  version,
  number,
}: {
  id: string;
  version: string;
  number: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  if (!open)
    return (
      <button
        type="button"
        className="font-medium text-cherry underline underline-offset-4"
        onClick={() => setOpen(true)}
      >
        Cancel order
      </button>
    );
  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!reason.trim()) {
          setError("Please enter a reason for cancelling.");
          return;
        }
        if (
          busy ||
          !window.confirm("Cancel order " + number + "? This cannot be undone.")
        )
          return;
        setError("");
        start(async () => {
          const result = await cancelOrder({ id, version, reason });
          if (result) setError(result);
        });
      }}
    >
      <label className="grid gap-2 font-medium">
        Why are you cancelling {number}?
        <textarea
          autoFocus
          required
          rows={3}
          maxLength={500}
          value={reason}
          disabled={busy}
          onChange={(e) => {
            setReason(e.target.value);
            setError("");
          }}
          className="border border-silver p-3 w-full"
          placeholder="Enter your reason"
        />
      </label>
      <small>
        Our fulfilment team can see this reason. Leave out sensitive details. (
        {reason.length}/500)
      </small>
      {error && (
        <p role="alert" className="text-cherry">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <button
          disabled={busy}
          type="submit"
          className="bg-cherry text-white px-4 py-3 disabled:opacity-50"
        >
          {busy ? "Cancelling…" : "Confirm cancellation"}
        </button>
        <button
          disabled={busy}
          type="button"
          onClick={() => {
            setOpen(false);
            setReason("");
            setError("");
          }}
        >
          Keep order
        </button>
      </div>
    </form>
  );
}
