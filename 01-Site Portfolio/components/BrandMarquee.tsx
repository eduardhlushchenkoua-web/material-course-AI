"use client";

import { useEffect, useRef } from "react";

const ROW_1 = [
  "Figma",
  "Photoshop",
  "JavaScript",
  "After Effects",
  "Webflow",
  "AI & LLM",
];

const ROW_2 = [
  "Premiere Pro",
  "WordPress",
  "Tilda",
  "UX / UI",
  "Motion",
  "Illustrator",
];

function Row({
  items,
  trackRef,
}: {
  items: string[];
  trackRef: React.Ref<HTMLDivElement>;
}) {
  const row = [...items, ...items];
  return (
    <div ref={trackRef} className="flex w-max items-center will-change-transform">
      {row.map((item, i) => (
        <span
          key={`${item}-${i}`}
          className="font-anton flex items-center whitespace-nowrap uppercase leading-[1.05] text-[clamp(2.9rem,6.6vw,6.4rem)]"
        >
          {item}
          <span
            className="mx-7 inline-block text-[0.38em] text-[var(--color-accent)] md:mx-11"
            aria-hidden="true"
          >
            ✦
          </span>
        </span>
      ))}
    </div>
  );
}

/** Two counter-rotating rows whose speed reacts to scroll velocity:
 *  fast scrolling whips the strip, then it eases back to a steady drift. */
export function BrandMarquee() {
  const row1 = useRef<HTMLDivElement | null>(null);
  const row2 = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let pos = 0;
    let boost = 0;
    let lastY = window.scrollY;

    const loop = () => {
      const y = window.scrollY;
      boost += Math.abs(y - lastY) * 0.03; // scroll velocity kick
      lastY = y;
      boost *= 0.92; // inertia decay
      pos += 0.5 + Math.min(boost, 9);

      const r1 = row1.current;
      if (r1) {
        const w = r1.scrollWidth / 2;
        if (w > 0) r1.style.transform = `translate3d(${-(pos % w)}px,0,0)`;
      }
      const r2 = row2.current;
      if (r2) {
        const w = r2.scrollWidth / 2;
        if (w > 0)
          r2.style.transform = `translate3d(${(pos % w) - w}px,0,0)`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <section
      aria-label="Tools and topics I teach"
      className="sect overflow-hidden py-2"
    >
      <Row items={ROW_1} trackRef={row1} />
      <Row items={ROW_2} trackRef={row2} />
    </section>
  );
}
