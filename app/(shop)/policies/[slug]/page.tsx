import { notFound } from "next/navigation";
import Link from "next/link";
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const policies: Record<string, string[]> = {
    privacy: [
      "Privacy Policy",
      "ZENSO uses Supabase for account details, shopping bags, orders and newsletter subscriptions. Session cookies keep you signed in. Your wishlist is stored in this browser and can be cleared by removing saved items.",
    ],
    terms: [
      "Terms and Conditions",
      "The catalogue is open for browsing. Saving an item or adding it to a bag does not reserve stock or place an order. Checkout is not available yet.",
    ],
    shipping: [
      "Shipping Policy",
      "Shipping regions, charges and delivery times have not yet been published. Existing customers can check order status in My orders.",
    ],
    returns: [
      "Return Policy",
      "Return terms are pending publication. You can cancel a pending or confirmed order in My orders by giving a reason. Paid orders require a verified refund first.",
    ],
  };
  const slug = (await params).slug;
  if (!Object.hasOwn(policies, slug)) notFound();
  const [title, body] = policies[slug];
  return (
    <section className="center">
      <h1>{title}</h1>
      <p className="max-w-xl">{body}</p>
      <Link href="/orders" className="underline">
        My orders
      </Link>
    </section>
  );
}
