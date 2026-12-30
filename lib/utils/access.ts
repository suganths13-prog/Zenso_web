import type { Role } from "@/types";
export const sections = {
  staff: ["dashboard", "orders", "customers", "profile"],
  admin: [
    "dashboard",
    "products",
    "categories",
    "orders",
    "customers",
    "inventory",
    "staff",
    "reports",
    "settings",
  ],
  customer: ["account", "orders"],
} as const;
// Call with a server-verified role before any protected data access in Part 2.
export function mayAccess(role: Role | null, area: Role, section: string) {
  return role === area && sections[area].some((key) => key === section);
}
