import { Configuration } from "@/components/checkout/PaymentAdmin";
import { enabled } from "@/lib/checkout/gateway";
import { settings } from "@/lib/checkout/validation";
import { createClient } from "@/lib/supabase/server";
import { OrderList, People } from "@/components/shared/Orders";
import type { Query } from "@/lib/orders/read";
import Directory from "@/components/admin/Directory";
import { checkRole } from "@/lib/auth/check-role";
import { sections } from "@/lib/utils/access";
import { notFound } from "next/navigation";
import Overview from "@/components/admin/Overview";
import Manager from "@/components/admin/Catalog";
import { readCatalog, readHistory } from "@/lib/catalog/read";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<Query>;
}) {
  const { section } = await params;
  if (!sections.admin.some((s) => s === section)) notFound();
  await checkRole("admin", section);
  const live = [
    "dashboard",
    "categories",
    "inventory",
    "products",
    "clothing-rack",
  ].includes(section);
  const paymentSettings =
    section === "orders"
      ? settings.parse(
          (await (await createClient()).rpc("checkout_options")).data,
        )
      : null;
  const query = await searchParams;
  const q = query.q ?? "";
  const title =
    section === "dashboard"
      ? "Overview"
      : section === "settings"
        ? "Website settings"
        : section.replace("-", " ");
  return (
    <>
      <header className="flex justify-between items-center mb-7 gap-2">
        <h1 className="capitalize">{title}</h1>
        <span className="badge">
          {live
            ? "Live catalog"
            : ["orders", "customers", "reports"].includes(section)
              ? "Live orders"
              : section === "staff"
                ? "Live accounts"
                : "Demo data"}
        </span>
      </header>
      {paymentSettings && (
        <Configuration {...paymentSettings} online={enabled()} />
      )}
      {section === "orders" ? (
        <OrderList area="admin" query={query} />
      ) : section === "customers" ? (
        <People area="admin" />
      ) : live ? (
        <Manager
          key={section + q}
          section={section}
          query={String(q)}
          catalog={await readCatalog(true)}
          history={section === "inventory" ? await readHistory() : []}
        />
      ) : section === "staff" ? (
        <Directory />
      ) : (
        <Overview section={section} />
      )}
    </>
  );
}
