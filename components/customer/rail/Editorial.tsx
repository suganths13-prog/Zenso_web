"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ArrowUp, ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Hanger } from "./Rail";
import { looks, digits, type Style } from "./collection";
import { money } from "@/lib/catalog/schema";
import { Newsletter } from "../Shopping";

export type Match = { slug: string; name: string; price: number };
function Picture({ src, alt = "" }: { src: string; alt?: string }) {
  return (
    <Image
      fill
      unoptimized
      src={"/rail/" + src + ".webp"}
      alt={alt}
      draggable={false}
    />
  );
}
const moments = [
  ["life0", 5, "Morning coffee"],
  ["life1", 0, "Along the shore"],
  ["life2", 7, "In the city"],
  ["life3", 3, "The courtyard"],
  ["scene1", 6, "Inside the workshop"],
] as const;
export default function Editorial({
  styles,
  matches,
}: {
  styles: Style[];
  matches: (Match | null)[];
}) {
  const section = useRef<HTMLDivElement>(null),
    strip = useRef<HTMLDivElement>(null);
  const [index, show] = useState(0);
  useEffect(() => {
    const track = section.current!.querySelector(".last-track")!;
    if (!window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        track.classList.add("drop-in");
        observer.disconnect();
      }
    });
    observer.observe(track);
    return () => observer.disconnect();
  }, []);
  function select(i: number) {
    document
      .getElementById("the-rail")
      ?.dispatchEvent(new CustomEvent("select-style", { detail: i }));
  }
  useEffect(() => {
    const el = section.current!;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let done = false,
      dispose = () => {};
    const init = async () => {
      dispose();
      if (media.matches) {
        el.classList.remove("motion");
        return;
      }
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (done || media.matches) return;
      gsap.registerPlugin(ScrollTrigger);
      el.classList.add("motion");
      const ctx = gsap.context(() => {
        ScrollTrigger.create({
          trigger: ".fitting",
          start: "top top",
          end: "bottom bottom",
          onUpdate: ({ progress }) =>
            show(Math.min(7, Math.floor(progress * 8))),
        });
        gsap.fromTo(
          ".tiles i",
          { scale: 1.02 },
          {
            scale: 0,
            stagger: { amount: 0.55, from: "center", grid: [4, 6] },
            ease: "power2.inOut",
            scrollTrigger: {
              trigger: ".tiles",
              start: "top 88%",
              end: "center 55%",
              scrub: 0.4,
            },
          },
        );
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: ".type-track",
            start: "top top",
            end: "bottom bottom",
            scrub: 0.35,
          },
        });
        tl.to(".type-label", { opacity: 0, duration: 0.2 })
          .to(
            "#letters text",
            {
              transformOrigin: "50% 50%",
              scale: 14,
              duration: 1,
              ease: "power2.in",
            },
            0,
          )
          .to(".type-mask", { opacity: 0, duration: 0.23 }, 0.7)
          .fromTo(
            ".atelier-scene img",
            { scale: 1.14 },
            { scale: 1, duration: 1.2 },
            0,
          )
          .fromTo(
            ".atelier-scene .scene-copy",
            { opacity: 0, y: 35 },
            { opacity: 1, y: 0, duration: 0.3 },
            0.88,
          );
      }, el);
      dispose = () => ctx.revert();
    };
    void init().catch(() => el.classList.remove("motion"));
    media.addEventListener("change", init);
    return () => {
      done = true;
      media.removeEventListener("change", init);
      dispose();
    };
  }, []);
  const current = looks[index];
  function view(i: number) {
    const m = matches[i],
      j = styles.findIndex((s) => s.look === i);
    return m ? (
      <Link href={"/products/" + m.slug}>
        View product · {money(m.price)} <ArrowUpRight />
      </Link>
    ) : j >= 0 ? (
      <button onClick={() => select(j)}>
        View details <ArrowUpRight />
      </button>
    ) : (
      <Link href="/collections">
        Shop collections <ArrowUpRight />
      </Link>
    );
  }
  return (
    <div ref={section} className="editorial">
      <section id="outfits" className="fitting">
        <div className="fitting-pin">
          <h2>
            One model.<em>Eight expressions.</em>
          </h2>
          <div className="outfit">
            {[index - 1, index + 1].map((i) => (
              <div className="echo" key={i}>
                <Picture src={"front" + ((i + 8) % 8)} />
              </div>
            ))}
            {looks.map((item, i) => (
              <div
                key={i}
                className={"pose" + (i === index ? " visible-pose" : "")}
                aria-hidden={i !== index}
              >
                {Math.abs(index - i) < 2 && (
                  <Picture
                    src={"model" + i}
                    alt={item.name + " in " + item.colour}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="outfit-info">
            <small>LOOK {digits(index + 1)} / 08</small>
            <h3>
              {matches[index]?.name ?? current.name}{" "}
              <em>in {current.colour}</em>
            </h3>
            {view(index)}
            <div className="rail-dots">
              {looks.map((l, i) => (
                <button
                  aria-label={"Look " + (i + 1)}
                  key={i}
                  aria-current={i === index}
                  onClick={() => {
                    const block =
                      section.current!.querySelector<HTMLElement>(".fitting")!;
                    if (section.current!.classList.contains("motion"))
                      window.scrollTo({
                        top:
                          window.scrollY +
                          block.getBoundingClientRect().top +
                          ((block.offsetHeight - innerHeight) * (i + 0.5)) / 8,
                        behavior: "instant",
                      });
                    show(i);
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="street scene">
        <Picture src="scene0" alt="Charcoal overcoat on a quiet street" />
        <div className="tiles">
          {Array.from({ length: 24 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
        <div className="scene-copy">
          <small>ZENSO / CITY SERIES</small>
          <h2>
            Between <em>streets.</em>
          </h2>
          {view(4)}
        </div>
      </section>
      <section className="type-track" id="our-story">
        <div className="atelier-scene scene">
          <Picture
            src="scene1"
            alt="Burnt orange corduroy in a sunlit tailoring workshop"
          />
          <div className="type-mask">
            <svg
              viewBox="0 0 1000 400"
              preserveAspectRatio="xMidYMid meet"
              aria-label="ZENSO"
            >
              <defs>
                <mask id="letters">
                  <rect width="100%" height="100%" fill="white" />
                  <text
                    x="500"
                    y="289"
                    textAnchor="middle"
                    fontFamily="Arial,sans-serif"
                    fontSize="250"
                    fontWeight="900"
                    textLength="925"
                    lengthAdjust="spacingAndGlyphs"
                    fill="black"
                  >
                    ZENSO
                  </text>
                </mask>
              </defs>
              <rect
                width="100%"
                height="100%"
                fill="#f5f2ec"
                mask="url(#letters)"
              />
            </svg>
            <span className="type-label">Designed with purpose.</span>
            <span className="type-label">Made to be worn.</span>
          </div>
          <div className="scene-copy">
            <small>SOMANUR · TAMIL NADU</small>
            <h2>
              Made to be <em>worn.</em>
            </h2>
            {view(6)}
          </div>
        </div>
      </section>
      <section className="moments">
        <div>
          <h2>
            Clothes for <em>everyday moments.</em>
          </h2>
          <div className="rail-controls">
            {[-1, 1].map((d) => (
              <button
                key={d}
                aria-label={d < 0 ? "Previous photo" : "Next photo"}
                onClick={() =>
                  strip.current?.scrollBy({
                    left: d * strip.current.clientWidth * 0.7,
                    behavior: matchMedia("(prefers-reduced-motion: reduce)")
                      .matches
                      ? "instant"
                      : "smooth",
                  })
                }
              >
                {d < 0 ? <ArrowLeft /> : <ArrowRight />}
              </button>
            ))}
          </div>
        </div>
        <div className="moment-strip" ref={strip}>
          {moments.map(([src, i, label]) => {
            const m = matches[i],
              j = styles.findIndex((s) => s.look === i);
            const content = (
              <>
                <div>
                  <Picture src={src} alt={label} />
                </div>
                <span>
                  {label}
                  <ArrowUpRight size={17} />
                </span>
                <small>
                  {m
                    ? m.name + " · " + money(m.price)
                    : looks[i].colour + " " + looks[i].name}
                </small>
              </>
            );
            return !m && j >= 0 ? (
              <button key={i} onClick={() => select(j)}>
                {content}
              </button>
            ) : (
              <Link key={i} href={m ? "/products/" + m.slug : "/collections"}>
                {content}
              </Link>
            );
          })}
        </div>
      </section>
      <section
        className="last-track"
        style={{ "--items": styles.length } as React.CSSProperties}
        aria-label="Browse the rail"
      >
        {styles.map((item, i) => (
          <button
            key={i}
            className="last-piece"
            style={{ "--fall": i * 95 + "ms" } as React.CSSProperties}
            aria-label={"Open " + item.name}
            onClick={() => select(i)}
          >
            <Hanger src={item.front} name={item.name} />
          </button>
        ))}
      </section>
      <Newsletter rail />
      <div className="signature">
        <a href="#the-rail">
          Back to top <ArrowUp size={17} />
        </a>
        <div>ZENSO</div>
      </div>
    </div>
  );
}
