"use client";

import { useEffect, useRef, useState } from "react";
import { courses } from "@/lib/courses";
import { CourseCover } from "./CourseCover";

/** Courses paired (randomly, fixed shuffle) with years — each slide mirrors
 *  the reference: YEAR / event label / image / description. */
const SLIDES: { year: string; label: string; id: string }[] = [
  { year: "2021", label: "Premiere Pro line", id: "premiere-pro" },
  { year: "2020", label: "JavaScript launch", id: "javascript-full" },
  { year: "2024", label: "UX with AI", id: "ux-figma-ai" },
  { year: "2023", label: "Motion in Figma", id: "motion-figma" },
  { year: "2020", label: "After Effects launch", id: "after-effects" },
  { year: "2025", label: "Engineer AI era", id: "engineer-ai" },
  { year: "2022", label: "Design theory", id: "design-theory" },
  { year: "2026", label: "Figma 2026 rebuild", id: "figma-uiux-2026" },
  { year: "2021", label: "WordPress course", id: "wordpress" },
  { year: "2023", label: "Webflow launch", id: "webflow" },
  { year: "2025", label: "Edición en español", id: "figma-uiux-es" },
  { year: "2022", label: "Tilda course", id: "tilda" },
  { year: "2026", label: "Photoshop with AI", id: "photoshop-2026-ai" },
  { year: "2024", label: "Figma advanced", id: "figma-uiux-advanced-eng" },
  { year: "2024", label: "React JS course", id: "react-full" },
  { year: "2021", label: "Web development", id: "webdev-basic" },
  { year: "2023", label: "Web dev advanced", id: "webdev-advanced" },
  { year: "2022", label: "Illustrator course", id: "illustrator" },
  { year: "2023", label: "Photoshop advanced", id: "photoshop-advanced" },
  { year: "2025", label: "Figma advanced RU", id: "figma-advanced-rus" },
];

function byId(id: string) {
  return courses.find((c) => c.id === id);
}

/** Sticky, scroll-driven horizontal timeline: the page scrolls down,
 *  the filmstrip travels to the right. */
export function TimelineSlider() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    if (mq.matches) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const section = sectionRef.current;
      const track = trackRef.current;
      if (!section || !track) return;
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = rect.height - vh;
      if (total <= 0) return;
      const progress = Math.min(1, Math.max(0, -rect.top / total));
      const max = Math.max(0, track.scrollWidth - window.innerWidth);
      track.style.transform = `translate3d(${-progress * max}px, 0, 0)`;
      if (barRef.current)
        barRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const strip = (
    <div
      ref={trackRef}
      className="flex w-max items-start gap-12 px-6 will-change-transform md:gap-20 md:px-12"
    >
      {SLIDES.map((s) => {
        const c = byId(s.id);
        if (!c) return null;
        const Tag = c.url ? "a" : "article";
        return (
          <Tag
            key={s.id}
            {...(c.url
              ? { href: c.url, target: "_blank", rel: "noreferrer" }
              : {})}
            className="group focus-ring block w-[280px] shrink-0 md:w-[380px]"
          >
            {/* year above the course, like the reference */}
            <div className="font-anton leading-none text-5xl md:text-7xl">
              {s.year}
            </div>
            <div className="font-anton mt-3 uppercase leading-tight text-lg md:text-2xl">
              {s.label}
            </div>

            <div className="cover-tint mt-5 overflow-hidden border border-[var(--color-line)]">
              <div className="transition-transform duration-500 group-hover:scale-[1.04]">
                <CourseCover
                  tool={c.tool}
                  category={c.category}
                  src={c.image}
                  alt={c.title}
                />
              </div>
            </div>

            <p className="mt-5 text-[0.95rem] leading-snug text-[var(--color-ink-70)] md:text-[1.02rem]">
              {c.blurb}
            </p>
            <p className="label mt-3 flex items-center gap-2">
              <span>
                ★ {c.rating.toFixed(1)} · {c.ratings.toLocaleString("en-US")}{" "}
                ratings
              </span>
              {c.url && (
                <span className="text-[var(--color-accent)] opacity-0 transition-opacity group-hover:opacity-100">
                  ↗ Stepik
                </span>
              )}
            </p>
          </Tag>
        );
      })}

      {/* tail slide */}
      <a
        href="https://www.udemy.com/"
        target="_blank"
        rel="noreferrer"
        className="sticker focus-ring mx-8 mt-24 shrink-0 rotate-[-4deg] !text-[0.8rem] transition-colors hover:bg-[var(--color-ink)] hover:text-[var(--color-paper)]"
      >
        Full catalog — 20+ courses on Udemy ↗
      </a>
    </div>
  );

  if (reduced) {
    // reduced motion: plain native horizontal scroll instead of scroll-jacking
    return (
      <section className="sect border-t border-[var(--color-line)] py-10">
        <div className="container-edge mb-6">
          <span className="label">The journey — 2020 → 2026</span>
        </div>
        <div className="overflow-x-auto">{strip}</div>
      </section>
    );
  }

  return (
    <section ref={sectionRef} className="sect relative h-[640vh]">
      <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
        <div className="container-edge mb-10 flex items-center justify-between">
          <span className="label">The journey — 2020 → 2026</span>
          <span className="label" aria-hidden="true">
            Scroll ↓ = travel →
          </span>
        </div>
        {strip}
        {/* travel progress */}
        <div className="container-edge mt-12">
          <div className="relative h-px w-full bg-[var(--color-line)]">
            <div
              ref={barRef}
              className="absolute inset-0 origin-left bg-[var(--color-ink)]"
              style={{ transform: "scaleX(0)" }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
