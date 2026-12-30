"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { changeOrder } from "@/lib/orders/actions";
import { title, type Status } from "@/lib/orders/workflow";
import type { Panel } from "@/types";
export default function Controls({
  id,
  version,
  area,
  allowed,
  assigned,
  team,
}: {
  id: string;
  version: string;
  area: Panel;
  allowed: Status[];
  assigned: string | null;
  team: { id: string; label: string }[];
}) {
  const [busy, start] = useTransition(),
    [message, set] = useState("");
  const router = useRouter();
  function submit(op: Parameters<typeof changeOrder>[0]["operation"]) {
    if (
      !confirm(
        op.kind === "assign"
          ? "Change who can access this order?"
          : op.next === "cancelled"
            ? "Cancel this order permanently?"
            : "Move this order to " + title(op.next) + "?",
      )
    )
      return;
    start(async () => {
      try {
        const result = await changeOrder({ id, area, version, operation: op });
        set(result);
        if (result === "Saved") router.refresh();
      } catch {
        set("Unable to confirm the update. Reload before retrying.");
      }
    });
  }
  return (
    <fieldset disabled={busy} className="grid gap-3 min-w-0">
      {allowed.map((next) => (
        <button
          key={next}
          className={next === "cancelled" ? "minor" : "action"}
          onClick={() => submit({ kind: "status", next })}
        >
          {next === "cancelled" ? "Cancel order" : "Mark as " + title(next)}
        </button>
      ))}
      {area === "admin" && (
        <div className="border-t border-light pt-3">
          <label>
            Assigned employee
            <select
              value={assigned ?? ""}
              onChange={(e) =>
                submit({ kind: "assign", next: e.target.value || null })
              }
            >
              <option value="">Unassigned</option>
              {assigned && !team.some((t) => t.id === assigned) && (
                <option value={assigned}>Inactive employee</option>
              )}
              {team.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          {!team.length && <small>No active staff available.</small>}
        </div>
      )}
      <p role="status">{busy ? "Saving…" : message}</p>
    </fieldset>
  );
}
export function ItemPhoto({ url }: { url: string | null }) {
  const [broken, set] = useState(false);
  return url?.startsWith("/media/product-images/") && !broken ? (
    <img
      className="thumb object-cover"
      alt=""
      src={url}
      onError={() => set(true)}
    />
  ) : (
    <small>Image unavailable</small>
  );
}
