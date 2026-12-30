import { checkRole } from "@/lib/auth/check-role";
import Content from "../../wishlist/page";
export default async function Page() {
  await checkRole("customer", "account", "/account/wishlist");
  return <Content />;
}
