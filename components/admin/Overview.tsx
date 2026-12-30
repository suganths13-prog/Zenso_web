import {
  IndianRupee,
  ShoppingBag,
  Users,
  Shirt,
  Clock,
  TriangleAlert,
} from "lucide-react";
import { catalog } from "@/services/demo";
import { Box, Metric, Table } from "@/components/ui/Data";
import { Orders, People } from "@/components/shared/Orders";
import { Charts } from "./Charts";
const stats = [
  ["Total revenue", "₹4,86,000", IndianRupee],
  ["Total orders", "214", ShoppingBag],
  ["Total customers", "186", Users],
  ["Total products", "48", Shirt],
  ["Pending orders", "24", Clock],
  ["Low stock products", "3", TriangleAlert],
] as const;
function Styles({ low = false }: { low?: boolean }) {
  return (
    <Box title={low ? "Low-stock alerts" : "Top-selling products"}>
      {catalog
        .filter((p) => !low || p.left < 5)
        .map((p) => (
          <div className="line" key={p.name}>
            <img
              className="size-11 rounded object-cover"
              alt=""
              src={"/" + p.image + ".webp"}
            />
            {p.name}
            <b className="ml-auto">
              {low ? p.left + " left" : p.sold + " sold"}
            </b>
          </div>
        ))}
    </Box>
  );
}
export default function Admin({ section }: { section: string }) {
  switch (section) {
    case "orders":
      return <Orders />;
    case "customers":
      return <People />;
    case "inventory":
      return <Styles low />;
    case "products":
      return <Styles />;
    case "categories":
      return (
        <Box title="Collection groups">
          <Table
            headers={["Category", "Products"]}
            rows={catalog.map((p, i) => [p.group, String([12, 16, 11, 9][i])])}
          />
        </Box>
      );
    case "staff":
      return (
        <Box title="Team directory">
          <Table
            headers={["Name", "Role"]}
            rows={[
              ["Meera Nair", "Operations"],
              ["Vikram Raj", "Fulfilment"],
            ]}
          />
        </Box>
      );
    case "settings":
      return (
        <Box title="Store preferences">
          ZENSO · India · INR
          <br />
          Configuration is read-only in this preview.
        </Box>
      );
    case "reports":
      return (
        <div className="duo">
          <Charts />
        </div>
      );
    default:
      return (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {stats.map(([label, value, icon]) => (
              <Metric key={label} {...{ label, value, icon }} />
            ))}
          </div>
          <div className="duo">
            <Charts />
            <Orders />
            <Styles />
            <People />
            <Styles low />
          </div>
        </>
      );
  }
}
