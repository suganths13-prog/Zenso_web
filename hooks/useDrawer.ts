"use client";
import { useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
export function useDrawer() {
  const ref = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  useEffect(() => {
    ref.current?.close();
  }, [path]);
  return {
    ref,
    open: () => ref.current?.showModal(),
    close: () => ref.current?.close(),
  };
}
