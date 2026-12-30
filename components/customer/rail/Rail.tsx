"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Grid2X2,
  ZoomIn,
  ZoomOut,
  MoveHorizontal,
} from "lucide-react";
import { Buy, HeartButton } from "../Shopping";
import ProductGallery from "../studio/ProductGallery";
import { money } from "@/lib/catalog/schema";
import { price } from "@/lib/shop/filter";
import { digits, type Style } from "./collection";

export function Hanger({
  src,
  name,
  eager = false,
}: {
  src: string;
  name: string;
  eager?: boolean;
}) {
  return (
    <>
      <svg className="wire" viewBox="0 0 240 70" aria-hidden="true">
        <path
          d="M111 13 C108 -4 132 -5 130 10 C129 18 120 18 120 25 L120 31 Q120 33 112 36 L32 63 Q24 69 38 69 H202 Q216 69 208 63 L128 36 Q120 33 120 31"
          stroke="currentColor"
          fill="none"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <span className="fabric">
        <Image
          src={src}
          alt={name}
          draggable={false}
          loading={eager ? "eager" : "lazy"}
          unoptimized
          fill
        />
      </span>
    </>
  );
}
function position(depth: number, open: boolean): CSSProperties {
  const past = depth < 0,
    d = Math.max(0, depth),
    x = open ? 50 : past ? 32 + depth * 68 : 32 + (73 * d) / (d + 2.95);
  const s = open ? 1.075 : past ? 1 - depth * 0.18 : 1 / (1 + d * 0.127);
  return {
    left: x + "%",
    top: (open ? 6 : 24 - x * 0.235) + "%",
    zIndex: 30 - Math.round(depth),
    opacity: open
      ? Math.max(0, 1 - Math.abs(depth))
      : past
        ? Math.min(1, (1 + depth) * 2)
        : 1,
    transform:
      "translateX(-50%) perspective(1450px) scale(" +
      s +
      ") rotateY(" +
      -Math.min(53, d * 26) +
      "deg)",
  };
}
export default function Rail({
  styles,
  category,
  hasGrid,
}: {
  styles: Style[];
  category: string;
  hasGrid: boolean;
}) {
  const count = styles.length;
  const [cursor, set] = useState(0),
    [open, expand] = useState(false),
    [back, flip] = useState(false),
    [zoom, magnify] = useState(1),
    [drag, slide] = useState(0),
    [intro, enter] = useState(true);
  const root = useRef<HTMLElement>(null),
    track = useRef<HTMLDivElement>(null);
  const pinch = useRef({ distance: 0, zoom: 1 });
  const gesture = useRef({ id: -1, x: 0, y: 0, t: 0, d: 0 }),
    suppress = useRef(false),
    last = useRef(0);
  const wrap = (i: number) => ((i % count) + count) % count;
  const index = wrap(cursor),
    style = styles[index],
    p = style.product;
  function choose(next: number, detail = open) {
    enter(false);
    set(next);
    slide(0);
    expand(detail);
    flip(false);
    magnify(1);
  }
  function step(n: number) {
    if (count > 1) choose(cursor + n);
  }
  useEffect(() => {
    const t = setTimeout(() => enter(false), 2350);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    const area = track.current!;
    function wheel(e: WheelEvent) {
      if (
        open ||
        count < 2 ||
        Math.abs(e.deltaX) <= Math.abs(e.deltaY) ||
        Math.abs(e.deltaX) < 4
      )
        return;
      e.preventDefault();
      if (Date.now() - last.current > 530) {
        enter(false);
        set((i) => i + Math.sign(e.deltaX));
        last.current = Date.now();
      }
    }
    area.addEventListener("wheel", wheel, { passive: false });
    return () => area.removeEventListener("wheel", wheel);
  }, [open, count]);
  useEffect(() => {
    const el = root.current!;
    const pick = (event: Event) => {
      const i = (event as CustomEvent<number>).detail;
      choose(i, true);
      el.scrollIntoView({ block: "start" });
      el.focus({ preventScroll: true });
    };
    el.addEventListener("select-style", pick);
    return () => el.removeEventListener("select-style", pick);
  }, []);
  const model =
    open && p?.model?.is_active && /\.(glb|gltf)$/i.test(p.model.model_url);
  return (
    <section
      className={
        "atelier" + (open ? " inspecting" : "") + (intro ? " arriving" : "")
      }
      id="the-rail"
      ref={root}
      aria-label={category + " clothing rail"}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (
          (e.target as Element).closest(
            "input,select,textarea,model-viewer,.purchase",
          )
        )
          return;
        if (e.key === "Escape") choose(cursor, false);
        if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
          e.preventDefault();
          step(e.key === "ArrowRight" ? 1 : -1);
        }
      }}
    >
      <div className="rail-bar">
        <div>
          <Link href="/collections">Collections</Link>
          <ChevronRight size={13} />
          {category}
        </div>
        {open ? (
          <button onClick={() => choose(cursor, false)}>
            <ArrowLeft size={16} /> Back to rail
          </button>
        ) : hasGrid ? (
          <a href="#category-grid">
            <Grid2X2 size={15} /> Grid view
          </a>
        ) : (
          <a href="#outfits">
            Lookbook <ArrowUpRight size={16} />
          </a>
        )}
      </div>
      <div className="rail-layout">
        <div className="rail-left">
          <div
            className="rail-stage"
            ref={track}
            role="group"
            aria-label="Swipe or use left and right arrow keys"
            tabIndex={0}
            onTouchStart={(e) => {
              if (!open || model || e.touches.length !== 2) return;
              const [a, b] = Array.from(e.touches);
              pinch.current = {
                distance: Math.hypot(
                  a.clientX - b.clientX,
                  a.clientY - b.clientY,
                ),
                zoom,
              };
              gesture.current.id = -1;
              suppress.current = true;
            }}
            onTouchMove={(e) => {
              if (
                !open ||
                model ||
                e.touches.length !== 2 ||
                !pinch.current.distance
              )
                return;
              const [a, b] = Array.from(e.touches);
              magnify(
                Math.max(
                  1,
                  Math.min(
                    2.6,
                    (pinch.current.zoom *
                      Math.hypot(
                        a.clientX - b.clientX,
                        a.clientY - b.clientY,
                      )) /
                      pinch.current.distance,
                  ),
                ),
              );
            }}
            onPointerDown={(e) => {
              if (model || !e.isPrimary || e.button !== 0) return;
              enter(false);
              suppress.current = false;
              gesture.current = {
                id: e.pointerId,
                x: e.clientX,
                y: e.clientY,
                t: e.timeStamp,
                d: 0,
              };
            }}
            onPointerMove={(e) => {
              const g = gesture.current;
              if (g.id !== e.pointerId) return;
              const dx = g.x - e.clientX;
              if (
                !g.d &&
                (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - g.y))
              )
                return;
              e.currentTarget.setPointerCapture(e.pointerId);
              suppress.current = true;
              g.d = dx;
              if (!open && count > 1)
                slide(
                  Math.max(
                    -0.99,
                    Math.min(0.99, dx / (e.currentTarget.clientWidth * 0.45)),
                  ),
                );
            }}
            onPointerCancel={() => {
              gesture.current.id = -1;
              slide(0);
            }}
            onPointerUp={(e) => {
              const g = gesture.current;
              if (e.pointerId !== g.id) return;
              g.id = -1;
              if (
                Math.abs(g.d) >
                  Math.min(75, e.currentTarget.clientWidth * 0.14) ||
                (Math.abs(g.d) > 16 &&
                  Math.abs(g.d) / (e.timeStamp - g.t) > 0.42)
              ) {
                if (open && style.back) flip(!back);
                else step(Math.sign(g.d));
              }
              slide(0);
            }}
          >
            {model ? (
              <ProductGallery key={p.id} p={p} />
            ) : (
              <>
                <svg
                  className="rail-rod"
                  viewBox="0 0 1000 1000"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d={open ? "M0 63 H1000" : "M0 243 L1000 8"}
                    stroke="#181715"
                    strokeWidth="5"
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    d={open ? "M0 63 H1000" : "M0 243 L1000 8"}
                    stroke="#98948c"
                    strokeWidth="1"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
                {Array.from(
                  { length: count > 1 ? count + 1 : 1 },
                  (_, i) => i - (count > 1 ? 1 : 0),
                ).map((offset) => {
                  const k = cursor + offset,
                    item = styles[wrap(k)],
                    front = offset === 0;
                  return (
                    <button
                      key={k}
                      className={"rail-piece" + (drag ? " following" : "")}
                      style={
                        {
                          ...position(offset - drag, open),
                          "--wait": 780 + 100 * (count - offset - 1) + "ms",
                          "--zoom": front ? zoom : 1,
                        } as CSSProperties
                      }
                      aria-label={
                        (front ? "View details for " : "Select ") + item.name
                      }
                      aria-hidden={offset < 0 || (open && !front)}
                      tabIndex={offset < 0 || (open && !front) ? -1 : 0}
                      disabled={offset < 0 || (open && !front)}
                      onClick={(e) => {
                        if (e.detail && suppress.current) return;
                        if (open) magnify(zoom > 1 ? 1 : 1.55);
                        else choose(k, front);
                      }}
                    >
                      <span className="sway">
                        <Hanger
                          src={
                            front && back && item.back ? item.back : item.front
                          }
                          name={item.name}
                          eager={front}
                        />
                      </span>
                    </button>
                  );
                })}
              </>
            )}
          </div>
          <div className="rail-controls">
            {count > 1 && (
              <button aria-label="Previous garment" onClick={() => step(-1)}>
                <ArrowLeft />
              </button>
            )}
            {open && !model ? (
              <div className="angles">
                <button aria-pressed={!back} onClick={() => flip(false)}>
                  Front
                </button>
                {style.back && (
                  <button aria-pressed={back} onClick={() => flip(true)}>
                    Back
                  </button>
                )}
                <button
                  aria-label="Toggle zoom"
                  onClick={() => magnify(zoom > 1 ? 1 : 1.55)}
                >
                  {zoom > 1 ? <ZoomOut /> : <ZoomIn />}
                </button>
              </div>
            ) : (
              <div className="rail-dots">
                {styles.map((item, i) => (
                  <button
                    key={i}
                    aria-label={"Show " + item.name}
                    aria-current={i === index}
                    onClick={() => choose(cursor + i - index)}
                  />
                ))}
              </div>
            )}
            {count > 1 && (
              <button aria-label="Next garment" onClick={() => step(1)}>
                <ArrowRight />
              </button>
            )}
          </div>
        </div>
        <article
          className="rail-info"
          key={cursor + "-" + open}
          aria-live="polite"
        >
          <div className="folio">
            <span>
              {digits(index + 1)} <i>/</i> {digits(count)}
            </span>
            <b />
            {p ? category : "Campaign preview"}
          </div>
          <h1>
            {style.name}
            {style.colour && <em>in {style.colour}</em>}
          </h1>
          {p && !open && <strong>{money(price(p))}</strong>}
          <p>{style.description}</p>
          {(!open || !p) && (
            <dl>
              {[
                ["Material", style.material],
                ["Fit", style.fit],
              ].map(
                ([key, value]) =>
                  value && (
                    <div key={key}>
                      <dt>{key}</dt>
                      <dd>{value}</dd>
                    </div>
                  ),
              )}
            </dl>
          )}
          {!open ? (
            <button className="rail-cta" onClick={() => choose(cursor, true)}>
              View details <ArrowUpRight />
            </button>
          ) : p ? (
            <>
              <Buy p={p} rail />
              <div className="rail-extra">
                <HeartButton p={p} />
                <Link href={"/products/" + p.slug}>Full product details ↗</Link>
              </div>
              <details>
                <summary>Size guide</summary>
                <p>
                  Compare the fit with a garment you already own. Measure across
                  the chest just below the sleeves and double the width. Choose
                  a roomier cut for layering.
                </p>
              </details>
            </>
          ) : (
            <>
              <p>Editorial look only. No stock is listed for this style.</p>
              <a href="#outfits" className="rail-cta">
                Explore the looks <ArrowUpRight />
              </a>
            </>
          )}
          {!open && count > 1 && (
            <small>
              <MoveHorizontal size={17} /> Swipe or use the arrows
            </small>
          )}
        </article>
      </div>
    </section>
  );
}
