"use client";
import { useRef } from "react";
import { ChevronRight, ChevronLeft } from "lucide-react";
import Link from "next/link";
const edits = [
  ["New in", "/products?edit=new"],
  ["Best sellers", "/products?edit=best"],
  ["All styles", "/products"],
  ["Lookbook", "/lookbook"],
];
export default function Shortcuts({ children }: { children: React.ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  function go(d: number) {
    const el = row.current!;
    el.scrollBy({
      left: d * el.clientWidth * 0.74,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <div className="shortcuts">
      <button aria-label="Previous categories" onClick={() => go(-1)}>
        <ChevronLeft />
      </button>
      <div className="shortcut-items" ref={row}>
        {edits.map(([label, href]) => (
          <Link prefetch={false} key={label} href={href} className="metal-tile">
            <span>{label}</span>
          </Link>
        ))}
        {children}
      </div>
      <button aria-label="More categories" onClick={() => go(1)}>
        <ChevronRight />
      </button>
    </div>
  );
}
