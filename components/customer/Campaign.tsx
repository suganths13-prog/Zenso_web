"use client";
import Link from "next/link";
import { ArrowRight, ArrowLeft } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
const slides = [
  [
    "/cherry.webp",
    "The menswear edit",
    "DEFINE",
    "YOUR STYLE.",
    "Discover the latest in modern men's fashion.",
    "Cherry suede jacket in afternoon light",
  ],
  [
    "/515.webp",
    "The casual edit",
    "DAILY",
    "ESSENTIALS.",
    "Easy layers and relaxed silhouettes.",
    "Black overshirt layered over a white tee",
  ],
  [
    "/0.webp",
    "The texture edit",
    "SOFT",
    "STRUCTURE.",
    "Explore considered details and tactile knits.",
    "Ivory textured knit polo",
  ],
];
export default function Campaign() {
  const [index, set] = useState(0);
  const [src, label, first, second, copy, alt] = slides[index];
  return (
    <section
      className={"campaign slide" + index}
      aria-label="Menswear campaign"
    >
      <Image
        key={src}
        src={src}
        fill
        sizes="100vw"
        alt={alt}
        preload={index === 0}
      />
      <div className="campaign-copy" aria-live="polite">
        <div className="eyebrow">{label}</div>
        <h1>
          {first}
          <br />
          {second}
        </h1>
        <p>{copy}</p>
        <div className="campaign-actions">
          <Link href="/collections">
            Shop collection <ArrowRight size={18} />
          </Link>
          <Link href="/lookbook">Explore lookbook</Link>
        </div>
      </div>
      <div className="slider">
        <span>0{index + 1}</span>
        <div>
          <i style={{ left: (index * 100) / 3 + "%" }} />
        </div>
        03
      </div>
      <div className="slide-arrows">
        <button
          aria-label="Previous campaign"
          onClick={() => set((index + 2) % 3)}
        >
          <ArrowLeft size={19} />
        </button>
        <button aria-label="Next campaign" onClick={() => set((index + 1) % 3)}>
          <ArrowRight size={19} />
        </button>
      </div>
    </section>
  );
}
