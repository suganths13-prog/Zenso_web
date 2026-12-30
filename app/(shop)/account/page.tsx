import Link from "next/link";
import { checkRole } from "@/lib/auth/check-role";
import { UserRound, MapPin, Heart, Package, ArrowUpRight } from "lucide-react";
export default async function Account() {
  const user = await checkRole("customer", "account");
  return (
    <section>
      <h1>My account</h1>
      <p>
        {user.full_name} · {user.email}
      </p>
      <div className="account-links">
        {(
          [
            ["profile", "Personal details", UserRound],
            ["addresses", "Delivery addresses", MapPin],
            ["orders", "Order history", Package],
            ["wishlist", "Saved styles", Heart],
          ] as const
        ).map(([path, label, Icon]) => (
          <Link key={path} href={"/account/" + path}>
            <Icon />
            {label}
            <ArrowUpRight />
          </Link>
        ))}
      </div>
    </section>
  );
}
