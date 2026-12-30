"use client";
import { useActionState, useEffect, useRef } from "react";
import type { Database } from "@/types/database.types";
import { changeAddress, updateProfile } from "@/lib/shop/account";
type Address = Database["public"]["Tables"]["addresses"]["Row"];
export function ProfileForm({
  name,
  phone,
  email,
}: {
  name: string;
  phone: string;
  email: string;
}) {
  const [message, action, pending] = useActionState(updateProfile, "");
  return (
    <form className="personal" action={action}>
      <label>
        Email address
        <input type="email" value={email} readOnly />
      </label>
      <label>
        Full name
        <input
          required
          autoComplete="name"
          name="full_name"
          defaultValue={name}
          maxLength={120}
        />
      </label>
      <label>
        Contact phone
        <input
          type="tel"
          autoComplete="tel"
          name="contact_phone"
          defaultValue={phone}
          maxLength={16}
          pattern="([+]?91)?[6-9][0-9]{9}"
        />
      </label>
      <small>Used for contact only. Your sign-in details stay the same.</small>
      <button disabled={pending} className="action">
        {pending ? "Saving…" : "Save profile"}
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
const labels = {
  full_name: "Full name",
  phone: "Mobile number",
  house_number: "House or flat number",
  street: "Street",
  area: "Area",
  landmark: "Landmark",
  city: "City",
  district: "District",
  state: "State",
  pincode: "PIN code",
};
export function AddressForm({ row }: { row?: Address }) {
  const [message, action, pending] = useActionState(changeAddress, "");
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (message === "Address saved." && !pending && ref.current)
      ref.current.open = false;
  }, [message, pending]);
  return (
    <article className="address-card">
      {row && (
        <>
          <div className="flex gap-3 flex-wrap items-center">
            <strong>{row.full_name}</strong>
            {row.is_default && <small>Default</small>}
          </div>
          <p>
            {[
              row.house_number,
              row.street,
              row.area,
              row.landmark,
              row.city,
              row.district,
              row.state,
              row.pincode,
            ]
              .filter(Boolean)
              .join(", ")}
          </p>
          <p>{row.phone}</p>
        </>
      )}
      <details ref={ref}>
        <summary>{row ? "Edit address" : "+ Add a delivery address"}</summary>
        <form className="personal" action={action}>
          <input type="hidden" name="op" value={row ? "update" : "add"} />
          {row && <input type="hidden" name="id" value={row.id} />}
          <div className="fields">
            {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => {
              const optional = ["area", "landmark", "district"].includes(k);
              return (
                <label key={k}>
                  {labels[k]}
                  {optional ? " (optional)" : ""}
                  <input
                    name={k}
                    required={!optional}
                    type={k === "phone" ? "tel" : "text"}
                    defaultValue={row?.[k] ?? ""}
                    pattern={
                      k === "phone"
                        ? "([+]?91)?[6-9][0-9]{9}"
                        : k === "pincode"
                          ? "[1-9][0-9]{5}"
                          : undefined
                    }
                    maxLength={k === "pincode" ? 6 : 120}
                  />
                </label>
              );
            })}
          </div>
          <button disabled={pending} className="action">
            Save address
          </button>
        </form>
      </details>
      {row && (
        <form action={action} className="address-tools">
          <input type="hidden" name="id" value={row.id} />
          {!row.is_default && (
            <button disabled={pending} name="op" value="default">
              Make default
            </button>
          )}
          <button
            disabled={pending}
            name="op"
            value="delete"
            onClick={(e) => {
              if (!confirm("Remove this delivery address?")) e.preventDefault();
            }}
          >
            Delete
          </button>
        </form>
      )}
      <p role="status">{pending ? "Saving…" : message}</p>
    </article>
  );
}
