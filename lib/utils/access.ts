import type { Panel, Role } from "@/types";
export type Area = Panel | "customer";
export const sections = {
  staff: ["dashboard", "orders", "customers", "profile"],
  admin: [
    "dashboard",
    "products",
    "categories",
    "inventory",
    "clothing-rack",
    "orders",
    "customers",
    "staff",
    "reports",
    "settings",
  ],
  customer: ["account", "orders", "cart", "checkout"],
} as const;
export function mayAccess(role: Role | null, area: Area, section?: string) {
  if (section && !sections[area].some((x) => x === section)) return false;
  if (area === "admin" && role === "super_admin") return true;
  return role === area && section !== "settings";
}
export function loginUrl(area: Area) {
  return area === "customer" ? "/login" : "/" + area + "/login";
}
export function home(role: Role) {
  return role === "customer"
    ? "/account"
    : role === "staff"
      ? "/staff/dashboard"
      : "/admin/dashboard";
}
