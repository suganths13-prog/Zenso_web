import { Box, Table } from "@/components/ui/Data";
import { orders } from "@/services/demo";
export function Orders() {
  return (
    <Box title="Recent orders">
      <Table headers={["Order", "Customer", "Total", "Status"]} rows={orders} />
    </Box>
  );
}
export function People({ activity = false }: { activity?: boolean }) {
  return (
    <Box
      title={
        activity ? "Recent customer activity" : "Recent customer registrations"
      }
    >
      {orders.slice(0, 4).map(([id, name], i) => (
        <div className="line" key={id}>
          <b className="avatar">{name[0]}</b>
          <div>
            {name}
            {activity && (
              <small className="block">
                {
                  [
                    "Placed order",
                    "Updated address for",
                    "Received order",
                    "Enquired about",
                  ][i]
                }{" "}
                {id}
              </small>
            )}
          </div>
          <small className="ml-auto">{[5, 18, 32, 54][i]} min ago</small>
        </div>
      ))}
    </Box>
  );
}
