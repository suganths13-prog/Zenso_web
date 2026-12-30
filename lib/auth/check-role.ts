import "server-only";
import { redirect } from "next/navigation";
import { getUser } from "./get-user";
import { loginUrl, mayAccess, type Area } from "@/lib/utils/access";
export async function checkRole(area: Area, section?: string) {
  const result = await getUser();
  if (!result.profile) redirect(loginUrl(area) + "?reason=" + result.error);
  if (!mayAccess(result.profile.role, area, section))
    redirect(loginUrl(area) + "?reason=denied");
  return result.profile;
}
