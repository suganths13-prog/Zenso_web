"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Crest } from "./Navbar";

const slides = [
  {
    title: "The Edit",
    line: "Signature menswear",
    image: "/signature.webp",
    mobile: "/signature-mobile.webp",
    alt: "Cherry blazer styled with an ivory shirt",
    href: "/collections",
    cta: "Shop now",
  },
  {
    title: "After Hours",
    line: "The outerwear edit",
    image: "/cherry.webp",
    mobile: "/cherry.webp",
    alt: "Cherry jacket in late afternoon light",
    href: "/lookbook",
    cta: "View lookbook",
  },
  {
    title: "The Rail",
    line: "Interactive styling studio",
    image: "/rail/scene1.webp",
    mobile: "/rail/scene1.webp",
    alt: "Corduroy jacket in the tailoring studio",
    href: "#studio",
    cta: "Explore now",
  },
];
export default function Campaign() {
  const [index, set] = useState(0),
    start = useRef<[number, number] | null>(null);
  const s = slides[index];
  function step(d: number) {
    set((i) => (i + slides.length + d) % slides.length);
  }
  return (
    <div
      className={"billboard art-" + index}
      aria-roledescription="carousel"
      role="region"
      aria-label="ZENSO campaigns"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
      onTouchStart={(e) =>
        (start.current = [e.touches[0].clientX, e.touches[0].clientY])
      }
      onTouchEnd={(e) => {
        if (!start.current) return;
        const dx = e.changedTouches[0].clientX - start.current[0];
        if (
          Math.abs(dx) > 55 &&
          Math.abs(e.changedTouches[0].clientY - start.current[1]) <
            Math.abs(dx)
        )
          step(dx > 0 ? -1 : 1);
        start.current = null;
      }}
    >
      <Link
        prefetch={false}
        href={s.href}
        key={index}
        className="billboard-link"
      >
        <picture>
          <source media="(max-width:700px)" srcSet={s.mobile} />
          {/* Precompressed art-directed images, no server resize on first visit. */}
          <img
            fetchPriority="high"
            decoding="async"
            width="1870"
            height="720"
            alt={s.alt}
            src={s.image}
          />
        </picture>
        <Crest />
        <div className="campaign-panel" aria-live="polite">
          <div>
            <h1>{s.title}</h1>
            <span>{s.line}</span>
          </div>
          <strong>{s.cta}</strong>
        </div>
      </Link>
      <button
        className="prev-ad"
        aria-label="Previous campaign"
        onClick={() => step(-1)}
      >
        <ChevronLeft />
      </button>
      <button
        className="next-ad"
        aria-label="Next campaign"
        onClick={() => step(1)}
      >
        <ChevronRight />
      </button>
      <div className="ad-index">
        {slides.map((slide, i) => (
          <button
            aria-label={"Show " + slide.title}
            key={i}
            aria-current={i === index}
            onClick={() => set(i)}
          />
        ))}
      </div>
    </div>
  );
}
