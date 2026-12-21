import { ArcTitle } from "./ArcTitle";
import { Parallax } from "./Parallax";
import { Polaroid } from "./Polaroid";
import { Reveal } from "./Reveal";

const META: [string, string][] = [
  ["Years", "2020 — present"],
  ["Role", "Author & instructor"],
  ["Platform", "Udemy"],
  ["Languages", "EN / RU / ES"],
  ["Learners", "29,529"],
];

export function Flagship() {
  return (
    <section className="sect container-edge relative">
      {/* title + stamp */}
      <Reveal>
        <div className="relative inline-block pt-8">
          <span className="absolute right-0 top-0 hidden rotate-[8deg] md:inline-block lg:-right-20 lg:top-2">
            <span className="sticker stamp inline-block">
              Bestseller ★ 3,301 ratings
            </span>
          </span>
          <h2 className="font-anton uppercase leading-[0.92] text-[clamp(3.2rem,9vw,8.5rem)]">
            Figma Web
            <br />
            Design
          </h2>
        </div>
      </Reveal>

      <div className="mt-10 grid grid-cols-1 gap-12 md:grid-cols-[minmax(260px,340px)_1fr] md:gap-16">
        {/* left — meta + essay */}
        <div>
          <dl className="space-y-1 border-t border-[var(--color-line)] pt-3">
            {META.map(([k, v]) => (
              <div key={k} className="flex gap-4">
                <dt className="label w-24 shrink-0 pt-[3px]">{k}</dt>
                <dd className="text-sm">{v}</dd>
              </div>
            ))}
          </dl>

          <p className="font-serif-d mt-16 text-5xl italic md:text-6xl">
            Flagship
          </p>
          <div className="mt-6 space-y-4 text-[1.05rem] leading-relaxed text-[var(--color-ink-70)]">
            <p>
              The Figma course line is where it all started — a complete path
              from the very first frame to advanced, production-grade
              interface work. What began as a single course in Russian has
              grown into a family of programs spanning three languages,
              beginner to advanced, UX theory to motion design.
            </p>
            <p>
              Over 3,300 real ratings on the foundations course alone, with
              graduates who moved from zero into working web designers. Each
              program is rebuilt yearly — the 2026 editions integrate AI
              tooling across the whole design workflow.
            </p>
          </div>
        </div>

        {/* right — scattered polaroids */}
        <div className="relative min-h-[540px] pt-16 md:min-h-[940px] md:pt-28">
          {/* first polaroid */}
          <Reveal
            delay={80}
            className="absolute left-0 top-20 w-[52%] max-w-[440px] hover:z-20 md:top-28"
          >
            <Parallax speed={0.07}>
              <Polaroid
                tool="Figma"
                category="Design"
                caption="UI/UX Web Design in Figma 2026 · EN"
                rotate={-5}
                src="/img/figma-uiux-2026.jpg"
                href="https://stepik.org/a/102520"
              />
            </Parallax>
          </Reveal>
          {/* arc label hugging the top of the first polaroid */}
          <Reveal
            delay={350}
            className="absolute left-[-1%] top-4 z-20 w-[260px] rotate-[-6deg] md:top-10 md:w-[400px]"
          >
            <ArcTitle text="Figma Design" color="#a08c4f" className="stamp w-full" />
          </Reveal>
          <Reveal
            delay={180}
            className="absolute right-0 top-[28%] w-[46%] max-w-[400px] hover:z-20"
          >
            <Parallax speed={-0.06}>
              <Polaroid
                tool="UX"
                category="Design"
                caption="Big UX course with AI · RU"
                rotate={6}
                src="/img/ux-ai.jpg"
                href="https://stepik.org/a/239215"
              />
            </Parallax>
          </Reveal>
          <Reveal
            delay={260}
            className="absolute bottom-0 left-[8%] w-[48%] max-w-[410px] hover:z-20"
          >
            <Parallax speed={0.1}>
              <Polaroid
                tool="Motion"
                category="Design"
                caption="Motion design & prototyping"
                rotate={-3}
                src="/img/motion-figma.jpg"
                href="https://stepik.org/a/128116"
              />
            </Parallax>
          </Reveal>
          {/* prominent rating stamp */}
          <Reveal
            delay={420}
            className="absolute bottom-[10%] right-[2%] z-10 rotate-[-9deg]"
          >
            <span className="stamp inline-flex items-center gap-2 rounded-full border-2 border-[var(--color-accent)] bg-[var(--color-paper)] px-5 py-3 font-mono text-[0.9rem] font-medium uppercase tracking-[0.12em] text-[var(--color-accent)]">
              <span className="text-lg leading-none">★</span> 4.9 · Hot &amp; New
            </span>
          </Reveal>
          {/* fill: languages badge (desktop only — avoids mobile collisions) */}
          <Reveal
            delay={500}
            className="absolute right-[10%] top-[3%] hidden rotate-[7deg] md:block"
          >
            <span className="sticker stamp inline-block">3 languages · EN / RU / ES</span>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
