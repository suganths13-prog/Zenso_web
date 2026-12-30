import { ShoppingBag, Clock, PackageCheck, Truck } from "lucide-react";
import { Metric, Box } from "@/components/ui/Data";
import { Orders, People } from "@/components/shared/Orders";
const stats = [
  ["Total assigned orders", "32", ShoppingBag],
  ["Pending orders", "6", Clock],
  ["Processing orders", "9", Truck],
  ["Delivered orders", "17", PackageCheck],
] as const;
export default function Staff({ section }: { section: string }) {
  if (section === "orders") return <Orders />;
  if (section === "customers") return <People activity />;
  if (section === "profile")
    return (
      <Box title="Staff profile">
        Meera Nair · Operations
        <br />
        meera@example.com
      </Box>
    );
  return (
    <>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map(([label, value, icon]) => (
          <Metric key={label} {...{ label, value, icon }} />
        ))}
      </div>
      <div className="duo">
        <Orders />
        <People activity />
      </div>
    </>
  );
}
