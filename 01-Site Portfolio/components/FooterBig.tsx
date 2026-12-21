import { Magnetic } from "./Magnetic";

const EMAIL = "fokeev.d.1992@gmail.com";

type Social = { label: string; href: string; icon: React.ReactNode };

const svg = {
  className: "shrink-0",
  width: 14,
  height: 14,
  viewBox: "0 0 24 24",
  fill: "currentColor",
  "aria-hidden": true,
} as const;

const SOCIALS: Social[] = [
  {
    label: "Telegram",
    href: "https://t.me/DmitriiFokeevEducation",
    icon: (
      <svg {...svg}>
        <path d="M21.94 4.5 2.9 11.84c-1.13.45-1.12 1.09-.2 1.37l4.88 1.52 1.9 5.68c.22.62.11.86.77.86.5 0 .73-.23 1.02-.5l2.36-2.3 4.9 3.62c.9.5 1.55.24 1.78-.83l3.2-15.07c.33-1.31-.5-1.9-1.37-1.5Z" />
      </svg>
    ),
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/dmitriy.fokeev/",
    icon: (
      <svg {...svg} fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    label: "YouTube",
    href: "https://www.youtube.com/@DmitriiFokeev",
    icon: (
      <svg {...svg}>
        <path d="M23 12s0-3.2-.4-4.7a2.5 2.5 0 0 0-1.77-1.77C19.3 5.1 12 5.1 12 5.1s-7.3 0-8.83.43A2.5 2.5 0 0 0 1.4 7.3C1 8.8 1 12 1 12s0 3.2.4 4.7a2.5 2.5 0 0 0 1.77 1.77C4.7 18.9 12 18.9 12 18.9s7.3 0 8.83-.43a2.5 2.5 0 0 0 1.77-1.77C23 15.2 23 12 23 12ZM9.75 15.02V8.98L15.5 12l-5.75 3.02Z" />
      </svg>
    ),
  },
  {
    label: "Stepik",
    href: "https://stepik.org/users/DmitriiFokeev",
    icon: (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/img/stepik.png"
        alt=""
        className="h-[14px] w-[14px] shrink-0 object-contain"
      />
    ),
  },
  {
    label: "Udemy",
    href: "https://www.udemy.com/user/dmitrii-4275/",
    icon: (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/img/udemy.svg"
        alt=""
        className="h-[15px] w-auto shrink-0 object-contain"
      />
    ),
  },
];

export function FooterBig() {
  return (
    <footer id="contact" className="pt-4 pb-16 md:pt-8 md:pb-24">
      <div className="container-edge">
        <span className="label">Email</span>
        <a
          href={`mailto:${EMAIL}`}
          className="wave-text font-serif-d focus-ring mt-2 block break-all leading-none tracking-[-0.01em] text-[clamp(1.9rem,5.6vw,5.2rem)] transition-colors hover:text-[var(--color-ink-70)]"
        >
          {EMAIL.split("").map((ch, i) => (
            <span key={i} style={{ "--i": i } as React.CSSProperties}>
              {ch}
            </span>
          ))}
        </a>

        <ul className="mt-10 flex flex-wrap gap-3">
          {SOCIALS.map((s) => (
            <li key={s.label}>
              <Magnetic strength={0.35}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  className="sticker focus-ring inline-flex items-center gap-2 transition-[transform,border-color] hover:border-[var(--color-ink)]"
                >
                  {s.icon}
                  {s.label}
                </a>
              </Magnetic>
            </li>
          ))}
        </ul>
      </div>

      <div className="container-edge mt-16 flex flex-col gap-2 border-t border-[var(--color-line)] py-4 md:flex-row md:items-center md:justify-between">
        <p className="label">
          © {new Date().getFullYear()} copyright Dmitrii Fokeev
        </p>
        <p className="label">Design &amp; developed by Dmitrii Fokeev</p>
      </div>
    </footer>
  );
}
