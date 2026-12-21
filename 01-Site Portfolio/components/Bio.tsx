import { ArcTitle } from "./ArcTitle";
import { Parallax } from "./Parallax";
import { Polaroid } from "./Polaroid";
import { Reveal } from "./Reveal";

export function Bio() {
  return (
    <section id="about" className="sect container-edge">
      {/* first block — flush to the right edge */}
      <Reveal>
        <div className="md:ml-auto md:max-w-[540px]">
          <p className="text-[1.08rem] leading-relaxed">
            I&apos;m an instructor, designer, and developer driven by the
            intersection of craft and clarity. Over{" "}
            <em className="font-serif-d not-italic">20,000 students</em>{" "}
            worldwide have taken my original online courses — more than 9,000
            real reviews, an average rating of 4.83 out of 5. I teach web
            design, web development, and the essential creative tools: Figma,
            Photoshop, Illustrator, After Effects. I&apos;ve spent years
            finding the throughline in each of them — the small set of ideas
            that makes everything else click.
          </p>
        </div>
      </Reveal>

      {/* collage band */}
      <div className="relative mt-20 h-[560px] md:mt-24 md:h-[860px]">
        <Reveal
          delay={300}
          className="absolute left-1/2 top-[30%] z-10 w-[250px] -translate-x-1/2 rotate-[4deg] md:w-[360px]"
        >
          <ArcTitle text="Bestsellers" color="#6f9e7d" className="stamp w-full" />
        </Reveal>
        <Reveal className="absolute left-0 top-0 w-[38%] max-w-[330px] hover:z-20">
          <Parallax speed={0.08}>
            <Polaroid tool="JS" category="Development" rotate={-7} caption="Полный курс по JavaScript" src="/img/javascript.jpg" href="https://stepik.org/a/130424" />
          </Parallax>
        </Reveal>
        <Reveal delay={100} className="absolute left-[33%] top-[42%] w-[36%] max-w-[310px] hover:z-20">
          <Parallax speed={-0.05}>
            <Polaroid tool="Ps" category="Adobe" rotate={4} caption="Photoshop 2026 with AI ★ 5.0" src="/img/photoshop.jpg" href="https://stepik.org/a/96072" />
          </Parallax>
        </Reveal>
        <Reveal delay={180} className="absolute right-0 top-[4%] w-[38%] max-w-[330px] hover:z-20 md:right-[2%]">
          <Parallax speed={0.06}>
            <Polaroid tool="AI" category="AI" rotate={8} caption="Engineer AI: LLM & Generative" src="/img/ai-engineer.jpg" href="https://stepik.org/a/270065" />
          </Parallax>
        </Reveal>
        <Reveal delay={240} className="absolute bottom-0 right-[16%] w-[34%] max-w-[300px] hover:z-20 max-md:hidden">
          <Parallax speed={-0.08}>
            <Polaroid tool="Wf" category="Development" rotate={-4} caption="Webflow — с нуля до результата" src="/img/webflow.jpg" href="https://stepik.org/a/199492" />
          </Parallax>
        </Reveal>
        <Reveal delay={380} className="absolute left-[6%] top-[70%] rotate-[-8deg]">
          <span className="sticker stamp inline-block">Highest rated</span>
        </Reveal>
        <Reveal delay={460} className="absolute right-[2%] top-[52%] rotate-[6deg]">
          <span className="sticker stamp inline-block">20+ courses</span>
        </Reveal>
      </div>

      {/* second block — flush to the left edge */}
      <Reveal>
        <div className="mt-20 md:mr-auto md:mt-24 md:max-w-[540px]">
          <p className="text-[1.08rem] leading-relaxed">
            Today my catalog spans{" "}
            <em className="font-serif-d not-italic">20+ programs</em> — from
            design theory and UX to JavaScript, Webflow, WordPress, video
            editing, and the AI workflows reshaping all of it. Students stay
            because the style is clear, engaging, and free of boring theory:
            every course is built around doing, not watching. I make learning
            fun, practical, and easy to follow — so you can enjoy the process
            and see real results. Outside of teaching I&apos;m endlessly
            curious: design systems, motion, new models, whatever ships next.
          </p>
        </div>
      </Reveal>
    </section>
  );
}
