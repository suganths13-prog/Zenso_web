"use client";
import { useActionState } from "react";
import { editName, manageAccount } from "@/lib/auth/actions";
import { Button } from "@/components/ui/Controls";
export function NameForm({
  name,
  staff = false,
}: {
  name: string;
  staff?: boolean;
}) {
  const [message, submit, pending] = useActionState(
    editName.bind(null, staff ? "staff" : "customer"),
    "",
  );
  return (
    <form action={submit}>
      <label>
        Full name
        <input name="full_name" required defaultValue={name} maxLength={120} />
      </label>
      <Button disabled={pending}>Save profile</Button>
      <p role="status">{message}</p>
    </form>
  );
}
export function AccessForm({ superAdmin }: { superAdmin: boolean }) {
  const [message, submit, pending] = useActionState(manageAccount, "");
  return (
    <form action={submit} className="mt-5 rounded-xl">
      <h2 className="font-bold">Manage verified accounts</h2>
      <p>
        Confirm the person's identity and user ID before granting access.
        Changing a staff member to a customer removes their assignments.
      </p>
      <label>
        User ID
        <input required name="target" placeholder="Verified account UUID" />
      </label>
      <label>
        Role
        <select className="block p-2" name="desired" required defaultValue="">
          <option value="" disabled>
            Select role
          </option>
          <option value="customer">Customer</option>
          <option value="staff">Staff</option>
          {superAdmin && <option value="admin">Admin</option>}
        </select>
      </label>
      <label>
        Employee code for new staff
        <input name="employee" maxLength={40} />
      </label>
      <label>
        Account status
        <select name="enabled" className="block p-2" required defaultValue="">
          <option value="" disabled>
            Select status
          </option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </label>
      <Button disabled={pending}>Apply change</Button>
      <p role="status">{message}</p>
    </form>
  );
}
