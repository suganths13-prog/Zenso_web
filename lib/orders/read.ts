import "server-only";
import { cache } from "react";
import { z } from "zod";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { checkRole } from "@/lib/auth/check-role";
import { pages } from "@/lib/catalog/read";
import type { Panel } from "@/types";

import { columns, queryOrders, type Query } from "./workflow";
export type { Query } from "./workflow";
export const summary = cache(async (area: Panel) => {
  await checkRole(area, "orders");
  const db = await createClient();
  return pages((a, b) =>
    db
      .from("orders")
      .select(columns)
      .order("created_at", { ascending: false })
      .order("id")
      .range(a, b),
  );
});
export type Summary = Awaited<ReturnType<typeof summary>>[number];
export async function list(area: Panel, params: Query) {
  await checkRole(area, "orders");
  const db = await createClient();
  return queryOrders(db, params);
}
export async function customers(area: Panel) {
  await checkRole(area, "customers");
  const db = await createClient();
  const rows = await pages((a, b) =>
    db
      .from("orders")
      .select(
        "customer_id,customer_name,customer_phone,customer_email,registered_at,created_at,order_number,id",
      )
      .order("created_at", { ascending: false })
      .order("id")
      .range(a, b),
  );
  const directory = new Map<
    string,
    {
      id: string;
      name: string | null;
      email: string | null;
      phone: string | null;
      joined: string | null;
      total: number;
      last?: (typeof rows)[number];
    }
  >();
  for (const r of rows) {
    const entry = directory.get(r.customer_id);
    if (entry) entry.total++;
    else
      directory.set(r.customer_id, {
        id: r.customer_id,
        name: r.customer_name,
        email: r.customer_email,
        phone: r.customer_phone,
        joined: r.registered_at,
        total: 1,
        last: r,
      });
  }
  if (area === "admin") {
    const profiles = await pages((a, b) =>
      db
        .from("profiles")
        .select("id,full_name,email,phone,created_at")
        .eq("role", "customer")
        .order("created_at", { ascending: false })
        .order("id")
        .range(a, b),
    );
    for (const p of profiles)
      if (!directory.has(p.id))
        directory.set(p.id, {
          id: p.id,
          name: p.full_name,
          email: p.email,
          phone: p.phone,
          joined: p.created_at,
          total: 0,
        });
  }
  return [...directory.values()];
}
export async function details(area: Panel, id: string) {
  await checkRole(area, "orders");
  if (!z.uuid().safeParse(id).success) notFound();
  const db = await createClient();
  const { data, error } = await db
    .from("orders")
    .select("*,order_items(*),order_status_history(*)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw Error("Unable to load order");
  if (!data) notFound();
  const team =
    area === "admin"
      ? await pages((a, b) =>
          db
            .from("profiles")
            .select("id,full_name,staff_profiles(employee_code)")
            .eq("role", "staff")
            .eq("is_active", true)
            .eq("email_verified", true)
            .order("id")
            .range(a, b),
        )
      : [];
  return {
    data,
    team: team
      .filter((p) => p.staff_profiles)
      .map((p) => ({
        id: p.id,
        label: p.full_name + " · " + p.staff_profiles!.employee_code,
      })),
  };
}
