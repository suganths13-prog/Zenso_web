"use client";
import { Bell, ChevronDown, Search, UserRound } from "lucide-react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { logout } from "@/lib/auth/actions";
import { useState } from "react";
export default function Toolbar({
  name,
  role,
  alerts,
}: {
  name: string;
  role: string;
  alerts: number;
}) {
  const [open, set] = useState("");
  const path = usePathname().split("/"),
    section = path[2];
  return (
    <div className="catalog toolbar">
      <div className="capitalize">
        <Link href="/admin/dashboard">Admin</Link> /{" "}
        <Link href={"/admin/" + section}>{section.replace("-", " ")}</Link>
        {path[3] && (path[3] === "new" ? " / New" : " / Details")}
      </div>
      <form className="plain flex items-center gap-2" action="/admin/products">
        <input
          name="q"
          aria-label="Search all products"
          placeholder="Search products…"
        />
        <button aria-label="Submit search">
          <Search size={18} />
        </button>
      </form>
      <button
        className="relative"
        aria-label={"Stock notifications: " + alerts}
        onClick={() => set(open === "bell" ? "" : "bell")}
      >
        <Bell size={20} />
        {alerts > 0 && <span className="count">{alerts}</span>}
      </button>
      <button
        aria-label="Profile menu"
        className="flex gap-1 items-center"
        onClick={() => set(open === "user" ? "" : "user")}
      >
        <UserRound size={20} />
        <ChevronDown size={15} />
      </button>
      {open && (
        <div className="box absolute top-full right-0 z-20 shadow-lg grid gap-4">
          {open === "bell" ? (
            <Link href="/admin/inventory" onClick={() => set("")}>
              {alerts} variants at five units or below · View inventory
            </Link>
          ) : (
            <>
              <b>{name}</b>
              {role === "super_admin" ? "Super administrator" : "Administrator"}
              <form className="plain" action={logout.bind(null, "admin")}>
                <button>Log out</button>
              </form>
            </>
          )}
        </div>
      )}
    </div>
  );
}
