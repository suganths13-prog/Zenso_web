import { checkRole } from "@/lib/auth/check-role";
import { readCatalog } from "@/lib/catalog/read";
import { Preview } from "@/components/catalog/Shared";
import Editor from "@/components/admin/Editor";
import Link from "next/link";
import { notFound } from "next/navigation";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ edit?: string; saved?: string }>;
}) {
  await checkRole("admin", "products");
  const { id } = await params,
    { edit, saved } = await searchParams;
  const { products, categories } = await readCatalog(true);
  const item = products.find((p) => p.id === id);
  if (!item && id !== "new") notFound();
  if (!item || edit)
    return (
      <>
        <h1 className="mb-6">{item ? "Edit product" : "New product"}</h1>
        <Editor initial={item} categories={categories} />
      </>
    );
  return (
    <div className="catalog">
      {saved && (
        <p className="badge" role="status">
          Product saved
        </p>
      )}
      <div className="duo">
        <section className="box">
          <Preview
            p={item}
            category={
              categories.find((c) => c.id === item.category_id)?.name ?? ""
            }
          />
        </section>
        <section className="box self-start">
          <h2>{item.sku}</h2>
          <p>
            {item.is_active ? "Active" : "Inactive"} · {item.tags.join(", ")}
          </p>
          <p>{item.description}</p>
          {item.variants.map((v) => (
            <div className="line flex-wrap" key={v.id}>
              {v.sku} · {v.size} / {v.colour} · {v.stock_quantity} units{" "}
              {!v.is_active && " · Inactive"}
            </div>
          ))}
          <Link
            className="action my-5 mr-4"
            href={"/admin/products/" + id + "?edit=1"}
          >
            Edit product
          </Link>
          <Link href="/admin/products">All products</Link>
        </section>
      </div>
    </div>
  );
}
