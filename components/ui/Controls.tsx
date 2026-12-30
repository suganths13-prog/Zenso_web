import Link from "next/link";
import { ArrowRight } from "lucide-react";
export function Wordmark() {
  return <span className="word">ZENSO</span>;
}
export function Action({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link className="action" href={href}>
      {children}
      <ArrowRight size={18} />
    </Link>
  );
}
export function Button(props: React.ComponentProps<"button">) {
  return <button {...props} className="action justify-center w-full" />;
}
