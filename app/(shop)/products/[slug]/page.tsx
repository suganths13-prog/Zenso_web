import { Buy, HeartButton } from "@/components/customer/Shopping";
import { readCatalog } from "@/lib/catalog/read";
import { Preview } from "@/components/catalog/Shared";
import { notFound } from "next/navigation";
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { products, categories } = await readCatalog();
  const p = products.find((item) => item.slug === slug);
  if (!p) notFound();
  return (
    <section className="edit grid md:grid-cols-2 gap-10">
      <Preview
        p={p}
        category={categories.find((c) => c.id === p.category_id)?.name ?? ""}
      />
      <div>
        <h1>{p.name}</h1>
        <HeartButton p={p} />
        <Buy p={p} />
        <p className="my-8 whitespace-pre-line">{p.description}</p>
        {Object.entries({
          Material: p.material,
          Fit: p.fit,
          Fabric: p.fabric,
          Care: p.care,
        }).map(
          ([label, value]) =>
            value && (
              <div key={label} className="line">
                <b>{label}</b>
                {value}
              </div>
            ),
        )}
      </div>
    </section>
  );
}
