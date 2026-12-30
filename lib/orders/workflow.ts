import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/types/database.types";
export type Order = Database["public"]["Tables"]["orders"]["Row"];
export type Status = Order["order_status"];
export const states = [
  "pending",
  "confirmed",
  "processing",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
] as const satisfies readonly Status[];
export const title = (v: string) =>
  v.replace(/_/g, " ").replace(/^./, (s) => s.toUpperCase());
export function when(value: string | null) {
  return value
    ? new Date(value).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";
}
export function options(
  row: Pick<Order, "order_status" | "payment_method" | "payment_status">,
  admin: boolean,
) {
  const index = states.indexOf(row.order_status);
  const allowed: Status[] = [];
  const cod = ["cod", "cash_on_delivery", "cash on delivery"].includes(
    row.payment_method.toLowerCase(),
  );
  if (
    !(row.payment_method === "razorpay" && row.payment_status !== "paid") &&
    index < 5 &&
    (row.payment_status === "paid" ||
      (row.payment_status === "pending" && (index < 3 || cod)))
  )
    allowed.push(states[index + 1]);
  if (index < (admin ? 4 : 2) && row.payment_status !== "paid")
    allowed.push("cancelled");
  return allowed;
}

export type Query = {
  q?: string;
  status?: string;
  date?: string;
  sort?: string;
  page?: string;
  customer?: string;
};
export const columns =
  "id,order_number,customer_id,customer_name,customer_phone,created_at,total_amount,payment_method,payment_status,order_status,assigned_to";
const schema = z.object({
  q: z.string().trim().max(100).catch(""),
  status: z.enum(states).optional().catch(undefined),
  date: z.iso.date().optional().catch(undefined),
  sort: z.enum(["oldest", "newest"]).catch("newest"),
  page: z.coerce.number().int().min(1).max(1000000).catch(1),
  customer: z.uuid().optional().catch(undefined),
});
export async function queryOrders(db: SupabaseClient<Database>, params: Query) {
  const filter = schema.parse(params);
  const term = filter.q
    .replace(/[^\p{L}\p{N} +#_-]/gu, "")
    .replace(/^#/, "")
    .replaceAll("_", "\\_")
    .trim();
  let query = db.from("orders").select(columns, { count: "exact" });
  if (term)
    query = query.or(
      ["order_number", "customer_name", "customer_phone"]
        .map((k) => k + ".ilike.*" + term + "*")
        .join(","),
    );
  if (filter.status) query = query.eq("order_status", filter.status);
  if (filter.customer) query = query.eq("customer_id", filter.customer);
  if (filter.date) {
    const start = new Date(filter.date + "T00:00:00+05:30");
    query = query
      .gte("created_at", start.toISOString())
      .lt("created_at", new Date(+start + 86400000).toISOString());
  }
  const from = (filter.page - 1) * 12;
  const { data, count, error } = await query
    .order("created_at", { ascending: filter.sort === "oldest" })
    .order("id")
    .range(from, from + 11);
  if (error) throw Error("Unable to load orders");
  return { rows: data, filter, total: count ?? 0 };
}

export function canCustomerCancel(
  order: Pick<Order, "order_status" | "payment_status">,
) {
  return (
    ["pending", "confirmed"].includes(order.order_status) &&
    order.payment_status !== "paid"
  );
}
