"use client";
import { createElement, useState } from "react";
import { Shirt } from "lucide-react";
import { money, discount, type Product } from "@/lib/catalog/schema";
export function Picture({ src, alt }: { src?: string | null; alt: string }) {
  const [missing, setMissing] = useState("");
  return src && src !== missing ? (
    <img
      loading="lazy"
      decoding="async"
      src={src}
      alt={alt}
      onError={() => setMissing(src)}
    />
  ) : (
    <div className="placeholder">
      <Shirt size={30} strokeWidth={1} />
      <small>{alt}</small>
    </div>
  );
}
export function Price({ p }: { p: Product }) {
  return (
    <div className="flex flex-wrap gap-2 items-center">
      <strong>{money(p.sale_price ?? p.base_price)}</strong>
      {discount(p) > 0 && (
        <>
          <del>{money(p.base_price)}</del>
          <span className="badge">{discount(p)}% off</span>
        </>
      )}
    </div>
  );
}
export function Viewer({ src }: { src: string }) {
  const [show, set] = useState(false),
    [failed, fail] = useState(false);
  if (failed) return <p>Model preview unavailable in this browser.</p>;
  if (!show)
    return (
      <button
        className="minor"
        type="button"
        onClick={async () => {
          try {
            await import("@google/model-viewer");
            set(true);
          } catch {
            fail(true);
          }
        }}
      >
        Preview model
      </button>
    );
  return createElement("model-viewer", {
    src,
    alt: "Product model",
    "camera-controls": true,
    "touch-action": "pan-y",
    style: { width: "100%", height: 320 },
    onError: () => fail(true),
  });
}
export function Preview({
  p,
  category,
  urls = {},
}: {
  p: Product;
  category: string;
  urls?: Record<string, string>;
}) {
  const [current, select] = useState(0);
  const variants = p.variants.filter((v) => v.is_active);
  const selected = p.images[current] ?? p.images[0];
  const count = variants.reduce((n, v) => n + v.stock_quantity, 0);
  const url = (x: string) => urls[x] ?? x;
  return (
    <div className="preview grid gap-3">
      <div className="photo">
        <Picture
          src={selected && url(selected.image_url)}
          alt={p.name || "Product preview"}
        />
      </div>
      {p.images.length > 1 && (
        <div className="flex gap-2 overflow-auto">
          {p.images.map((i, k) => (
            <button
              type="button"
              key={i.image_url}
              className="thumb shrink-0"
              aria-label={i.image_type + " " + (k + 1)}
              onClick={() => select(k)}
            >
              <Picture src={url(i.image_url)} alt={i.image_type} />
            </button>
          ))}
        </div>
      )}
      <small>
        {category}
        {p.new_arrival ? " · New arrival" : ""}
      </small>
      <h2>{p.name || "Product name"}</h2>
      <Price p={p} />
      <p>{p.short_description}</p>
      <b>{count ? count + " available" : "Out of stock"}</b>
      <div className="flex flex-wrap gap-2">
        {variants.map((v, i) => (
          <span
            key={i}
            className={"choice " + (!v.stock_quantity ? "opacity-60" : "")}
          >
            {v.colour} / {v.size} ·{" "}
            {v.stock_quantity
              ? money((p.sale_price ?? p.base_price) + v.price_adjustment)
              : "Sold out"}
          </span>
        ))}
      </div>
      {p.model && (
        <Viewer key={p.model.model_url} src={url(p.model.model_url)} />
      )}
    </div>
  );
}
