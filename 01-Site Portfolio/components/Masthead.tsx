import { Magnetic } from "./Magnetic";
import { Parallax } from "./Parallax";
import { TitleScale } from "./TitleScale";

const NAME = "Dmitrii Fokeev";

export function Masthead() {
  return (
    <header className="overflow-x-clip px-3 pt-3 md:px-6">
      {/* top hairline row */}
      <div className="flex items-start justify-between gap-4 pb-1">
        <span className="label max-w-[60%]">Instructor — 20+ online courses</span>
        <Magnetic strength={0.35}>
          <a
            href="#contact"
            className="focus-ring inline-block whitespace-nowrap font-mono text-[0.72rem] font-medium uppercase tracking-[0.1em] text-[var(--color-ink)] transition-colors hover:text-[var(--color-accent)] md:text-[0.85rem] md:tracking-[0.16em]"
          >
            Get in touch&nbsp;↗
          </a>
        </Magnetic>
      </div>

      {/* masthead — full-bleed heavy grotesque; letters cascade in after the reveal */}
      <TitleScale>
        <h1 className="cascade font-anton relative z-10 -ml-[0.04em] overflow-hidden whitespace-nowrap uppercase leading-[0.9] tracking-[-0.005em] text-[clamp(3.2rem,12.6vw,15rem)]">
          {NAME.split("").map((ch, i) => (
            <span
              key={i}
              style={{ "--i": i } as React.CSSProperties}
              aria-hidden="true"
            >
              {ch === " " ? " " : ch}
            </span>
          ))}
          <span className="sr-only">{NAME}</span>
        </h1>
      </TitleScale>

      {/* hero band: disciplines + portrait bleeding to the right edge */}
      <div className="mt-8 grid grid-cols-1 gap-8 md:mt-14 md:grid-cols-[1fr_46vw] md:gap-12">
        <div className="flex flex-col justify-end pb-4 md:justify-center md:pb-24 md:pl-1">
          <svg
            className="draw-arrow mb-10 ml-1 hidden md:block"
            width="72"
            height="72"
            viewBox="0 0 54 54"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M8 6c14 4 30 14 36 38m0 0-9-8m9 8 3-12"
              pathLength="100"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <ul className="font-serif-d space-y-1 leading-[1.08] text-[clamp(2.4rem,4.5vw,4.6rem)]">
            <li>Web Design</li>
            <li>Web Development</li>
            <li>AI &amp; Neural Networks</li>
            <li className="italic text-[var(--color-ink-70)]">
              Online Education
            </li>
          </ul>
          <p className="label mt-10">
            29,529 learners&nbsp;&nbsp;·&nbsp;&nbsp;11,359 reviews&nbsp;&nbsp;·&nbsp;&nbsp;4.83&nbsp;/&nbsp;5
          </p>
        </div>

        <div className="relative -mr-3 md:-mr-6">
          <span
            className="absolute -left-10 top-2 z-10 hidden font-mono text-[0.8rem] font-medium uppercase tracking-[0.24em] text-[var(--color-ink)] md:block"
            style={{ writingMode: "vertical-rl" }}
            aria-hidden="true"
          >
            Featured&nbsp;↓↓
          </span>
          {/* portrait lags behind the scroll inside a fixed frame */}
          <div className="aspect-[5/6] w-full overflow-hidden md:aspect-[13/12]">
            <Parallax speed={-0.09} className="h-full w-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/portrait.png"
                alt="Dmitrii Fokeev — black and white portrait"
                className="h-full w-full scale-110 object-cover grayscale"
                style={{ objectPosition: "47% 10%" }}
                loading="eager"
              />
            </Parallax>
          </div>
        </div>
      </div>
    </header>
  );
}
