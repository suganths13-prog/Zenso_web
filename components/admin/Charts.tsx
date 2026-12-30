import { Box } from "@/components/ui/Data";
import { Breakdown } from "@/components/shared/Orders";
import { summary } from "@/lib/orders/read";
import { money } from "@/lib/catalog/schema";
export async function Charts() {
  const rows = await summary("admin");
  const sales = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(Date.now() + 19800000 - (6 - i) * 86400000)
      .toISOString()
      .slice(0, 10);
    const total = rows
      .filter(
        (r) =>
          r.payment_status === "paid" &&
          new Date(Date.parse(r.created_at) + 19800000)
            .toISOString()
            .slice(0, 10) === day,
      )
      .reduce((sum, r) => sum + (r.total_amount ?? 0), 0);
    return { day, total };
  });
  const max = Math.max(1, ...sales.map((s) => s.total));
  return (
    <div className="grid md:grid-cols-2 gap-5">
      <Box title="Paid orders">
        <small>By order date · Last seven days in IST</small>
        {sales.map(({ day, total }) => (
          <div className="statusline" key={day}>
            <span>{day}</span>
            <span className="meter">
              <i style={{ width: (100 * total) / max + "%" }} />
            </span>
            <b>{money(total)}</b>
          </div>
        ))}
      </Box>
      <Breakdown area="admin" rows={rows} />
    </div>
  );
}
