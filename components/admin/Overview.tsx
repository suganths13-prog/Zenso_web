import { Box } from "@/components/ui/Data";
import { Orders, People } from "@/components/shared/Orders";
import { Charts } from "./Charts";
export default function Overview({ section }: { section: string }) {
  if (section === "orders") return <Orders />;
  if (section === "customers") return <People />;
  if (section === "reports")
    return (
      <div className="duo">
        <Charts />
      </div>
    );
  return (
    <Box title="Store preferences">
      ZENSO · India · INR
      <br />
      Configuration is read-only in this preview.
    </Box>
  );
}
