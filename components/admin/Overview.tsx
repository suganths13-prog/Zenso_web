import { Box } from "@/components/ui/Data";
import { Charts } from "./Charts";
export default function Overview({ section }: { section: string }) {
  if (section === "reports")
    return (
      <div className="catalog fulfillment">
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
