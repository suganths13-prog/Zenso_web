"use client";
import { useEffect, useState, useRef } from "react";
import type { ModelViewerElement } from "@google/model-viewer";
import { ZoomIn, ZoomOut, RotateCcw, Maximize, Minimize } from "lucide-react";
import type { Item } from "@/lib/catalog/read";
import { Photo } from "../Shopping";
type Media = Pick<Item, "name" | "images" | "model">;
export function ProductViewer({
  src,
  name,
  onFail,
  viewer,
}: {
  src: string;
  name: string;
  onFail: () => void;
  viewer: React.RefObject<ModelViewerElement | null>;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [ready, set] = useState(false);
  useEffect(() => {
    let alive = true;
    const node = host.current!;
    const failed = () => {
      if (alive) onFail();
    };
    const timer = setTimeout(failed, 45000);
    const loaded = () => {
      clearTimeout(timer);
      if (alive) set(true);
    };
    import("@google/model-viewer")
      .then(() => {
        if (!alive) return;
        const el = document.createElement("model-viewer") as ModelViewerElement;
        el.setAttribute("camera-controls", "");
        el.setAttribute("touch-action", "pan-y");
        el.setAttribute("interaction-prompt", "none");
        el.setAttribute("shadow-intensity", "0.7");
        if (matchMedia("(prefers-reduced-motion: reduce)").matches)
          el.setAttribute("interpolation-decay", "0");
        el.setAttribute("alt", name);
        el.addEventListener("load", loaded);
        el.addEventListener("error", failed);
        el.style.cssText = "display:block;width:100%;height:100%";
        viewer.current = el;
        node.appendChild(el);
        el.src = src;
      })
      .catch(failed);
    return () => {
      alive = false;
      clearTimeout(timer);
      const el = viewer.current;
      if (el) {
        el.removeEventListener("load", loaded);
        el.removeEventListener("error", failed);
        el.remove();
      }
      viewer.current = null;
    };
  }, [src, name, viewer, onFail]);
  return (
    <>
      <div ref={host} className="model-stage" />
      {!ready && (
        <p role="status" className="rack-note">
          Loading model…
        </p>
      )}
    </>
  );
}
export default function ProductGallery({ p }: { p: Media }) {
  const viewer = useRef<ModelViewerElement | null>(null),
    stage = useRef<HTMLDivElement>(null);
  const [selected, select] = useState(0),
    [zoom, scale] = useState(1),
    [model, show] = useState(false),
    [failed, fail] = useState(false),
    [large, enlarge] = useState(false);
  const image = p.images[selected];
  const source =
    p.model?.is_active && /\.(glb|gltf)$/i.test(p.model.model_url)
      ? p.model.model_url
      : null;
  const [failure] = useState(() => () => {
    fail(true);
    show(false);
    scale(1);
  });
  function change(i: number) {
    select(i);
    scale(1);
    show(false);
  }
  function adjust(n: number) {
    if (model) viewer.current?.zoom(n * 3);
    else scale((v) => Math.max(1, Math.min(3, v + n * 0.5)));
  }
  function reset() {
    scale(1);
    const el = viewer.current;
    if (el) {
      el.cameraOrbit = "0deg 75deg 105%";
      el.cameraTarget = "auto auto auto";
      el.fieldOfView = "auto";
      el.jumpCameraToGoal();
    }
  }
  useEffect(() => {
    const sync = () => enlarge(document.fullscreenElement === stage.current);
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") enlarge(false);
    };
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("keydown", close);
    };
  }, []);
  async function expand() {
    if (document.fullscreenElement === stage.current) {
      await document.exitFullscreen();
      return;
    }
    if (large) {
      enlarge(false);
      return;
    }
    try {
      await stage.current!.requestFullscreen();
    } catch {
      enlarge(true);
    }
  }
  return (
    <div className={"product-gallery" + (large ? " expanded" : "")} ref={stage}>
      <div className="product-stage">
        {model && source ? (
          <ProductViewer
            src={source}
            viewer={viewer}
            name={p.name}
            onFail={failure}
          />
        ) : image ? (
          <button
            className="zoom-frame"
            key={image.image_url}
            aria-label={zoom > 1 ? "Reset image zoom" : "Zoom image"}
            onClick={() => scale(zoom > 1 ? 1 : 2)}
            onPointerMove={(e) => {
              const box =
                e.currentTarget.parentElement!.getBoundingClientRect();
              e.currentTarget.style.transformOrigin =
                ((e.clientX - box.left) * 100) / box.width +
                "% " +
                ((e.clientY - box.top) * 100) / box.height +
                "%";
            }}
            style={{ transform: "scale(" + zoom + ")" }}
          >
            <Photo
              src={image.image_url}
              alt={p.name + " · " + image.image_type}
              sizes="(max-width:768px) 100vw,50vw"
            />
          </button>
        ) : (
          <p className="no-photo">No photographs available.</p>
        )}
      </div>
      {failed && <p role="status">The 3D model could not be loaded.</p>}
      <div className="studio-tools">
        {source && !failed && (
          <button
            className="view-mode"
            onClick={() => {
              scale(1);
              show(!model);
            }}
          >
            {model ? "Exit 3D" : "View in 3D"}
          </button>
        )}
        {(image || model) && (
          <>
            <button aria-label="Zoom in" onClick={() => adjust(1)}>
              <ZoomIn />
            </button>
            <button aria-label="Zoom out" onClick={() => adjust(-1)}>
              <ZoomOut />
            </button>
            <button aria-label="Reset view" onClick={reset}>
              <RotateCcw />
            </button>
            <button
              aria-label={large ? "Exit full screen" : "Full screen"}
              onClick={expand}
            >
              {large ? <Minimize /> : <Maximize />}
            </button>
          </>
        )}
      </div>
      <div className="studio-thumbs">
        {p.images.map((img, i) => (
          <button
            key={img.id}
            aria-label={img.image_type + " view " + (i + 1)}
            aria-pressed={!model && i === selected}
            onClick={() => change(i)}
          >
            <span>
              <Photo src={img.image_url} alt="" sizes="70px" />
            </span>
            {img.image_type}
          </button>
        ))}
      </div>
    </div>
  );
}
