"use client";
import { useRef } from "react";
import { ChevronRight, ChevronLeft } from "lucide-react";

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
        {children}
      </div>
      <button aria-label="More categories" onClick={() => go(1)}>
        <ChevronRight />
      </button>
    </div>
  );
}
