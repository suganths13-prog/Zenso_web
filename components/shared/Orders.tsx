import Link from "next/link";
import type { Panel } from "@/types";
import { Box } from "@/components/ui/Data";
import { money } from "@/lib/catalog/schema";
import { states, when, title } from "@/lib/orders/workflow";
import { list, customers, type Query, type Summary } from "@/lib/orders/read";
export function Badge({ value }: { value: string }) {
  return <span className={"badge " + title(value)}>{title(value)}</span>;
}
export function DataGrid({
  labels,
  rows,
  empty,
}: {
  labels: string[];
  rows: { id: string; cells: React.ReactNode[] }[];
  empty: string;
}) {
  if (!rows.length) return <p className="empty">{empty}</p>;
  return (
    <div className="overflow-auto">
      <table>
        <thead>
          <tr>
            {labels.map((l) => (
              <th key={l}>{l}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              {r.cells.map((cell, i) => (
                <td key={labels[i]} data-label={labels[i]}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function Orders({
  rows,
  area,
  compact = false,
}: {
  rows: Summary[];
  area: Panel;
  compact?: boolean;
}) {
  const labels = compact
    ? ["Order ID", "Customer", "Total", "Status", "Action"]
    : [
        "Order ID",
        "Customer",
        "Date · IST",
        "Total",
        "Payment method",
        "Payment status",
        "Order status",
        "Action",
      ];
  return (
    <DataGrid
      labels={labels}
      empty="No orders to display."
      rows={rows.map((o) => {
        const href = "/" + area + "/orders/" + o.id;
        return {
          id: o.id,
          cells: [
            <Link key="id" href={href}>
              {o.order_number}
            </Link>,
            o.customer_name || "—",
            ...(compact ? [] : [when(o.created_at)]),
            money(o.total_amount ?? 0),
            ...(compact
              ? []
              : [
                  title(o.payment_method),
                  <Badge key="pay" value={o.payment_status} />,
                ]),
            <Badge key="status" value={o.order_status} />,
            <Link key="view" aria-label={"View " + o.order_number} href={href}>
              View →
            </Link>,
          ],
        };
      })}
    />
  );
}
export async function OrderList({
  area,
  query,
}: {
  area: Panel;
  query: Query;
}) {
  const { filter, rows, total } = await list(area, query);
  const path = "/" + area + "/orders";
  function href(n: number) {
    const search = new URLSearchParams();
    for (const [k, v] of Object.entries(filter))
      if (v) search.set(k, String(v));
    search.set("page", String(n));
    return path + "?" + search;
  }
  return (
    <div className="catalog fulfillment">
      <form className="tools box" action={path} key={JSON.stringify(filter)}>
        {filter.customer && (
          <input type="hidden" name="customer" value={filter.customer} />
        )}
        <input
          aria-label="Order number, customer or phone"
          name="q"
          placeholder="Order, name or phone"
          defaultValue={filter.q}
          maxLength={100}
        />
        <select
          name="status"
          aria-label="Order status"
          defaultValue={filter.status ?? ""}
        >
          <option value="">All statuses</option>
          {states.map((s) => (
            <option key={s} value={s}>
              {title(s)}
            </option>
          ))}
        </select>
        <input
          type="date"
          name="date"
          aria-label="Order date in India"
          defaultValue={filter.date}
        />
        <select
          name="sort"
          aria-label="Sort by date"
          defaultValue={filter.sort}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
        <button className="action">Apply</button>
        <Link href={path}>Clear</Link>
      </form>
      <Box
        title={
          (filter.customer
            ? "Customer history"
            : area === "staff"
              ? "Assigned orders"
              : "All orders") +
          " · " +
          total
        }
      >
        <Orders rows={rows} area={area} />
        <div className="flex justify-between mt-5 gap-4">
          <small>
            Page {filter.page} of {Math.max(1, Math.ceil(total / 12))}
          </small>
          {filter.page > 1 && (
            <Link href={href(filter.page - 1)}>Previous</Link>
          )}
          {filter.page * 12 < total && (
            <Link href={href(filter.page + 1)}>Next</Link>
          )}
        </div>
      </Box>
    </div>
  );
}
export async function People({ area }: { area: Panel }) {
  const entries = await customers(area);
  return (
    <div className="catalog fulfillment">
      <Box
        title={
          area === "staff"
            ? "Customers with assigned orders"
            : "Customer directory"
        }
      >
        <DataGrid
          labels={[
            "Customer",
            "Mobile",
            "Email",
            "Registered · IST",
            "Total orders",
            "Recent order",
            "History",
          ]}
          empty="No customers to display."
          rows={entries.map((c) => ({
            id: c.id,
            cells: [
              c.name || "—",
              c.phone || "—",
              c.email || "—",
              when(c.joined),
              c.total,
              c.last ? (
                <Link key="last" href={"/" + area + "/orders/" + c.last.id}>
                  {c.last.order_number} · {when(c.last.created_at)}
                </Link>
              ) : (
                "—"
              ),
              <Link
                key="history"
                href={"/" + area + "/orders?customer=" + c.id}
              >
                View orders
              </Link>,
            ],
          }))}
        />
        {area === "staff" && (
          <small>
            Counts and history include only orders currently assigned to you.
          </small>
        )}
      </Box>
    </div>
  );
}
export function Breakdown({ rows, area }: { rows: Summary[]; area: Panel }) {
  return (
    <Box title="Order status overview">
      {states.map((s) => {
        const n = rows.filter((r) => r.order_status === s).length;
        return (
          <Link
            className="statusline"
            key={s}
            href={"/" + area + "/orders?status=" + s}
          >
            <span>{title(s)}</span>
            <span className="meter">
              <i
                style={{
                  width: (rows.length ? (100 * n) / rows.length : 0) + "%",
                }}
              />
            </span>
            <b>{n}</b>
          </Link>
        );
      })}
    </Box>
  );
}
