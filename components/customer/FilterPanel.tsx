"use client";
import { useState, useId } from "react";
import { SlidersHorizontal, ChevronDown } from "lucide-react";
export default function FilterPanel({
  children,
  count,
}: {
  children: React.ReactNode;
  count: number;
}) {
  const [open, set] = useState(false);
  const id = useId();
  return (
    <div className="filter-panel">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => set(!open)}
      >
        <SlidersHorizontal size={16} />
        Filter & sort{count > 0 ? " (" + count + ")" : ""}
        <ChevronDown size={17} />
      </button>
      <div id={id}>{children}</div>
    </div>
  );
}
