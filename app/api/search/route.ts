import { storefront } from "@/lib/shop/read";
import { keywords, matches } from "@/lib/shop/filter";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q")?.trim().slice(0, 150);
  if (!q || q.length < 2) return Response.json([]);
  const { products, categories, offline } = await storefront();
  if (offline) return Response.json([], { status: 503 });
  const names = new Map(categories.map((c) => [c.id, c.name]));
  const results = [];
  for (const p of products) {
    if (
      p.is_active &&
      names.has(p.category_id) &&
      matches(keywords(p, names.get(p.category_id) ?? ""), q)
    )
      results.push({ name: p.name, slug: p.slug });
    if (results.length === 6) break;
  }
  return Response.json(results);
}
