"use client";

import { useEffect, useState } from "react";

const COURSE_URL = "https://stepik.org/a/102520";

const ITEMS = [
  "Учебный проект Дмитрия Фокеева",
  "Хотите научиться создавать такие сайты с нуля? Присоединяйтесь на курс ↗",
  "A training project by Dmitrii Fokeev",
  "Want to learn to build sites like this? Join the course ↗",
];

function Bar({ onDismiss }: { onDismiss?: () => void }) {
  const row = [...ITEMS, ...ITEMS];
  return (
    <div className="container-edge flex items-center gap-3 py-1.5">
      <span className="shrink-0 rounded-full bg-[var(--color-paper)] px-2 py-[2px] font-mono text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-[var(--color-ink)]">
        Demo
      </span>

      <div className="marquee flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_4%,#000_96%,transparent)]">
        <a
          href={COURSE_URL}
          target="_blank"
          rel="noreferrer"
          className="marquee-track items-center text-[0.8rem] text-[var(--color-paper)]/85 transition-colors hover:text-[var(--color-paper)]"
          style={{ animationDuration: "34s" }}
        >
          {row.map((item, i) => (
            <span key={i} className="flex items-center whitespace-nowrap">
              {item}
              <span
                className="mx-5 text-[var(--color-accent)]"
                aria-hidden="true"
              >
                ✦
              </span>
            </span>
          ))}
        </a>
      </div>

      <button
        type="button"
        aria-label="Dismiss"
        onClick={onDismiss}
        className="focus-ring shrink-0 p-1 text-[var(--color-paper)]/60 transition-colors hover:text-[var(--color-paper)]"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M6 6l12 12M18 6L6 18"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  );
}

/** Fixed one-line marquee strip: a training project by Dmitrii Fokeev, with a
 *  join CTA. The whole ticker links to the course; pauses on hover. A hidden
 *  clone reserves height so page content is never covered. */
export function CourseBanner() {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem("edu-banner") === "off") setHidden(true);
  }, []);

  if (hidden) return null;

  const dismiss = () => {
    sessionStorage.setItem("edu-banner", "off");
    setHidden(true);
  };

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-50 border-b border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-paper)]">
        <Bar onDismiss={dismiss} />
      </div>
      <div className="invisible" aria-hidden="true">
        <Bar />
      </div>
    </>
  );
}
