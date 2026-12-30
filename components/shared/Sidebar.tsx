"use client";
import {
  LayoutDashboard,
  GalleryHorizontal,
  Shirt,
  Tags,
  ShoppingBag,
  Users,
  Boxes,
  UserRoundCog,
  ChartColumn,
  Settings,
  UserRound,
  Menu,
  X,
  LogOut,
} from "lucide-react";
import { useDrawer } from "@/hooks/useDrawer";
import { logout } from "@/lib/auth/actions";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wordmark } from "@/components/ui/Controls";
import type { Panel } from "@/types";
const icons = {
  dashboard: LayoutDashboard,
  "clothing-rack": GalleryHorizontal,
  products: Shirt,
  categories: Tags,
  orders: ShoppingBag,
  customers: Users,
  inventory: Boxes,
  staff: UserRoundCog,
  reports: ChartColumn,
  settings: Settings,
  profile: UserRound,
};
export default function Sidebar({
  area,
  items,
}: {
  area: Panel;
  items: readonly (keyof typeof icons)[];
}) {
  const path = usePathname(),
    menu = useDrawer();
  const nav = (
    <>
      <Wordmark />
      <small className="uppercase tracking-[.24em] mt-1 mb-9">
        {area} workspace
      </small>
      <nav>
        {items.map((key) => {
          const Icon = icons[key],
            href = "/" + area + "/" + key;
          return (
            <Link
              onClick={menu.close}
              key={key}
              href={href}
              aria-current={href === path ? "page" : undefined}
            >
              <Icon size={18} />
              {area === "admin" && key === "dashboard"
                ? "Overview"
                : key === "settings"
                  ? "Website settings"
                  : key.replace("-", " ")}
            </Link>
          );
        })}
      </nav>
      <form className="plain mt-auto" action={logout.bind(null, area)}>
        <button>
          <LogOut size={18} />
          Log out
        </button>
      </form>{" "}
    </>
  );
  return (
    <>
      <aside className="rail hidden lg:flex">{nav}</aside>
      <div className="mobilebar lg:hidden">
        <button aria-label="Open menu" onClick={menu.open}>
          <Menu />
        </button>
        <Wordmark />
        {area}
      </div>
      <dialog ref={menu.ref} className="rail">
        <button
          className="absolute right-5 top-8"
          aria-label="Close"
          onClick={menu.close}
        >
          <X />
        </button>
        {nav}
      </dialog>
    </>
  );
}
