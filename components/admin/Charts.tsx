import { Box } from "@/components/ui/Data";
const sales = [42, 65, 54, 88, 71, 98, 68];
const breakdown = [
  ["Delivered", 152, "#8B1538"],
  ["Processing", 38, "#171719"],
  ["Pending", 24, "#C0C0C0"],
] as const;
export function Charts() {
  return (
    <>
      <Box title="Sales overview">
        <small>Last 7 days · Revenue in ₹ thousands</small>
        <div className="flex gap-3 mt-5">
          {sales.map((n, i) => (
            <div key={i} className="flex-1 text-center text-xs">
              <div className="h-40 flex flex-col justify-end items-center">
                {n}
                <div className="bar" style={{ height: n * 1.35 }} />
              </div>
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}
            </div>
          ))}
        </div>
      </Box>
      <Box title="Order status">
        <div className="ring">
          <strong>214</strong>orders
        </div>
        {breakdown.map(([label, n, color]) => (
          <div key={label} className="flex items-center gap-2 mt-2">
            <i className="rounded-full size-2" style={{ background: color }} />
            {label}
            <b className="ml-auto">{n}</b>
          </div>
        ))}
      </Box>
    </>
  );
}
