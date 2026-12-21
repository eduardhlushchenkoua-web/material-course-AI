"use client";

import { useEffect, useState } from "react";

/** Page intro: a counter (1 → 100) glides from the left edge to the right,
 *  then the site is revealed by a square growing from the center. */
export function PageLoader({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState(0); // float, drives position
  const [done, setDone] = useState(false); // counter finished → start reveal
  const [revealed, setRevealed] = useState(false); // reveal finished → drop clip

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setProgress(100);
      setDone(true);
      setRevealed(true);
      document.documentElement.dataset.revealed = "true";
      return;
    }

    // Safety net: timers keep firing even when requestAnimationFrame is
    // paused (e.g. a backgrounded tab), so the content is never left hidden.
    const finish = () => {
      setProgress(100);
      setDone(true);
      document.documentElement.dataset.revealed = "true";
    };
    const safety = setTimeout(() => {
      finish();
      setTimeout(() => setRevealed(true), 400);
    }, 3800);

    let raf = 0;
    let p = 0;
    const start = performance.now();
    let last = start;

    // brief holds at a few marks — feels like data loading in chunks
    const stalls = [
      { at: 24, ms: 200 },
      { at: 51, ms: 320 },
      { at: 78, ms: 240 },
    ];
    let stallIndex = 0;
    let pauseUntil = 0;

    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      // faster glide overall; held near the top until the page has loaded,
      // with a 2.2s fallback so it always completes.
      const ready =
        document.readyState === "complete" || now - start > 2200;
      const cap = ready ? 100 : 90;

      if (now >= pauseUntil) {
        p = Math.min(p + dt * 0.072, cap);
        if (stallIndex < stalls.length && p >= stalls[stallIndex].at) {
          p = stalls[stallIndex].at;
          pauseUntil = now + stalls[stallIndex].ms;
          stallIndex++;
        }
      }
      setProgress(p);
      if (p >= 100) {
        clearTimeout(safety);
        setTimeout(() => {
          setDone(true);
          // signals the masthead cascade + arrow draw to start
          document.documentElement.dataset.revealed = "true";
        }, 180);
        setTimeout(() => setRevealed(true), 180 + 2000);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(safety);
    };
  }, []);

  return (
    <>
      {!done && (
        <div
          className="fixed inset-0 z-[100] bg-[var(--color-paper)]"
          aria-hidden="true"
        >
          <span
            className="font-anton absolute bottom-4 leading-none text-[clamp(6rem,14vw,13rem)]"
            style={{
              left: `${progress}%`,
              transform: `translateX(-${progress}%)`,
            }}
          >
            {Math.floor(progress)}
          </span>
        </div>
      )}
      <div
        style={
          revealed
            ? undefined
            : {
                clipPath: done
                  ? "inset(0 0 0 0)"
                  : "inset(50% 50% 50% 50%)",
                transition:
                  "clip-path 1.8s cubic-bezier(0.65, 0, 0.35, 1)",
              }
        }
      >
        {children}
      </div>
    </>
  );
}
