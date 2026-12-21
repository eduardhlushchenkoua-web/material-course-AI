"use client";

import { useEffect, useRef } from "react";

const FINAL_SCALE = 0.34;

/** As the page scrolls the masthead shrinks and glides down-right, coming to
 *  rest at the bottom-left corner over the portrait, then scrolls away. */
export function TitleScale({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let tx = 0;
    let ty = 0;

    const measure = () => {
      const el = ref.current;
      if (!el) return;
      const header = el.closest("header");
      const photo = header?.querySelector("img");
      if (!photo) return;
      const prev = el.style.transform;
      el.style.transform = "none";
      const t = el.getBoundingClientRect();
      const ph = photo.getBoundingClientRect();
      el.style.transform = prev;
      // park the shrunk title in the photo's bottom-left corner with an EQUAL
      // gap from the left and bottom edges (a consistent right-angle margin)
      const scaledW = t.width * FINAL_SCALE;
      const scaledH = t.height * FINAL_SCALE;
      const gap = ph.width * 0.045;
      const want = ph.left + gap - t.left;
      const max = ph.right - gap - scaledW - t.left;
      tx = Math.max(ph.left - t.left, Math.min(want, max));
      ty = ph.bottom - gap - t.top - scaledH;
      if (ty < 0) ty = 0;
    };

    const update = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const p = Math.min(1, window.scrollY / (window.innerHeight * 0.85));
      const s = 1 - (1 - FINAL_SCALE) * p;
      el.style.transform = `translate(${(p * tx).toFixed(1)}px, ${(
        p * ty
      ).toFixed(1)}px) scale(${s.toFixed(4)})`;
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onResize = () => {
      measure();
      update();
    };

    measure();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("load", onResize);
    // re-measure once fonts/images settle
    const t = setTimeout(onResize, 400);
    return () => {
      clearTimeout(t);
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", onResize);
    };
  }, []);

  return (
    <div
      ref={ref}
      className="relative z-30 -ml-2 w-fit bg-[var(--color-paper)] px-2 py-1"
      style={{ transformOrigin: "left top", willChange: "transform" }}
    >
      {children}
    </div>
  );
}
