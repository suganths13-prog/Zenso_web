"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  RotateCw,
  MoveHorizontal,
} from "lucide-react";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import type { Piece } from "@/lib/shop/studio";
import { money } from "@/lib/catalog/schema";
import { Photo } from "../Shopping";
const Scene = dynamic(() => import("./Scene"), {
  ssr: false,
  loading: () => <p role="status">Loading rack…</p>,
});
class Boundary extends Component<{ children: ReactNode; fail: () => void }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  componentDidCatch(error: Error) {
    console.warn("Rack renderer unavailable", error.message);
    this.props.fail();
  }
  render() {
    return this.state.error ? null : this.props.children;
  }
}
export default function Rack({ items }: { items: Piece[] }) {
  const root = useRef<HTMLDivElement>(null),
    pointer = useRef<{
      id: number;
      x: number;
      y: number;
      angle: number;
      moved: boolean;
    } | null>(null);
  const [active, setActive] = useState(false),
    [failed, fail] = useState(false),
    [ready, loaded] = useState(false);
  const [current, set] = useState(0),
    [angle, rotate] = useState(-0.46),
    [over, hover] = useState<number | null>(null);
  const router = useRouter();
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (!window.IntersectionObserver) {
      setActive(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setActive(true);
          observer.disconnect();
        }
      },
      { rootMargin: "320px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (active && !ready && !failed) {
      const timer = setTimeout(() => fail(true), 25000);
      return () => clearTimeout(timer);
    }
  }, [active, ready, failed]);
  if (!items.length) return null;
  const item = items[current] ?? items[0],
    isProduct = item.price !== undefined;
  const step = (d: number) => set((i) => (i + d + items.length) % items.length);
  const turn = (d: number) => rotate((a) => a + d);
  return (
    <section className="rack-zone" aria-label="Interactive clothing rack">
      <div className="rack-layout">
        <div
          className="rack-stage"
          ref={root}
          tabIndex={0}
          role="group"
          aria-label="Clothing rack. Arrow keys select, A and D rotate, Enter opens the selection."
          onKeyDown={(e) => {
            if (e.target !== e.currentTarget) return;
            switch (e.key) {
              case "ArrowLeft":
                step(-1);
                break;
              case "ArrowRight":
                step(1);
                break;
              case "a":
              case "A":
                turn(-0.26);
                break;
              case "d":
              case "D":
                turn(0.26);
                break;
              case "Enter":
                router.push(item.href);
                break;
              case "Home":
                rotate(-0.46);
                break;
              default:
                return;
            }
            e.preventDefault();
          }}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return;
            pointer.current = {
              id: e.pointerId,
              x: e.clientX,
              y: e.clientY,
              angle,
              moved: false,
            };
          }}
          onPointerMove={(e) => {
            const p = pointer.current;
            if (!p || p.id !== e.pointerId || !e.buttons) return;
            const delta = e.clientX - p.x;
            if (Math.abs(delta) > 5 || Math.abs(e.clientY - p.y) > 6)
              p.moved = true;
            if (p.moved) {
              e.currentTarget.setPointerCapture(e.pointerId);
              rotate(p.angle + (delta * 5) / e.currentTarget.clientWidth);
            }
          }}
          onPointerCancel={() => (pointer.current = null)}
          onLostPointerCapture={() => hover(null)}
        >
          {failed ? (
            <div className="rack-fallback">
              {items.map((p, i) => (
                <button
                  key={p.id}
                  aria-pressed={i === current}
                  onClick={() => set(i)}
                >
                  {p.name}
                </button>
              ))}
              <small>3D unavailable. Select a style to explore.</small>
            </div>
          ) : (
            active && (
              <Boundary fail={() => fail(true)}>
                <Scene
                  items={items}
                  index={current}
                  angle={angle}
                  over={over}
                  hover={hover}
                  ready={() => loaded(true)}
                  fail={() => fail(true)}
                  open={(i) => {
                    if (!pointer.current?.moved) {
                      set(i);
                      router.push(items[i].href);
                    }
                  }}
                />
              </Boundary>
            )
          )}
          {!failed && !ready && (
            <small role="status" className="rack-note">
              Preparing the rack…
            </small>
          )}
          {ready && !failed && (
            <div className="rack-note">
              <MoveHorizontal size={16} /> Drag to rotate
            </div>
          )}
        </div>
        <div className="rack-info">
          <div className="eyebrow">The clothing rack</div>
          <div aria-live="polite" className="rack-selection">
            {item.image && (
              <Link className="frame" href={item.href}>
                <Photo src={item.image} alt={item.name} sizes="120px" />
              </Link>
            )}
            <div>
              <h2>{item.name}</h2>
              {item.price !== undefined && <strong>{money(item.price)}</strong>}
            </div>
          </div>
          <p>
            {isProduct
              ? "Illustrated silhouettes. Open the product for exact details."
              : "Explore the collections through illustrated silhouettes."}
          </p>
          <Link className="action" href={item.href}>
            {isProduct ? "View Product" : "View collection"}
            <ArrowRight size={17} />
          </Link>
          <div className="studio-tools">
            <button aria-label="Previous garment" onClick={() => step(-1)}>
              <ArrowLeft />
            </button>
            <span>
              {current + 1} / {items.length}
            </span>
            <button aria-label="Next garment" onClick={() => step(1)}>
              <ArrowRight />
            </button>
            {!failed && (
              <>
                <button
                  aria-label="Rotate rack left"
                  onClick={() => turn(-0.32)}
                >
                  <RotateCcw />
                </button>
                <button
                  aria-label="Rotate rack right"
                  onClick={() => turn(0.32)}
                >
                  <RotateCw />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
