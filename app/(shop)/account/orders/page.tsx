import { checkRole } from "@/lib/auth/check-role";
import Content from "../../orders/page";
export default async function Page() {
  await checkRole("customer", "account", "/account/orders");
  return <Content />;
}
