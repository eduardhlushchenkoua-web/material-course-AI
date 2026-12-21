"use client";

import { createElement, useEffect, useRef, useState } from "react";

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  /** delay in ms before the element animates in */
  delay?: number;
  as?: "div" | "section" | "li" | "article";
}

export function Reveal({
  children,
  className = "",
  delay = 0,
  as = "div",
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let done = false;
    let io: IntersectionObserver | null = null;

    const cleanup = () => {
      io?.disconnect();
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };

    const show = () => {
      if (done) return;
      done = true;
      setShown(true);
      cleanup();
    };

    // Position check — also serves as a fallback for environments where
    // IntersectionObserver never delivers entries.
    const check = () => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.95 && r.bottom > 0) show();
    };

    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(
        (entries) => entries.forEach((e) => e.isIntersecting && show()),
        { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
      );
      io.observe(el);
    }
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    check();

    return cleanup;
  }, []);

  return createElement(
    as,
    {
      ref,
      className: `reveal ${shown ? "is-in" : ""} ${className}`,
      style: delay
        ? ({
            transitionDelay: `${delay}ms`,
            "--reveal-delay": `${delay}ms`,
          } as React.CSSProperties)
        : undefined,
    },
    children
  );
}
