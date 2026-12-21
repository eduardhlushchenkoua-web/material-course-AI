import { Parallax } from "./Parallax";
import { Polaroid } from "./Polaroid";

/** Compact band of drifting course covers — the "floating products" beat.
 *  Cards gently parallax on scroll within a normal-height section. */
export function FloatBand() {
  return (
    <section
      aria-hidden="true"
      className="sect container-edge relative h-[360px] md:h-[520px]"
    >
      <div className="absolute left-[6%] top-[8%] w-[150px] rotate-[-6deg] md:w-[230px]">
        <Parallax speed={0.12}>
          <Polaroid tool="Ae" category="Adobe" rotate={-6} src="/img/after-effects.jpg" href="https://stepik.org/a/177850" />
          <p className="label mt-2 text-center">After Effects</p>
        </Parallax>
      </div>
      <div className="absolute right-[8%] top-0 w-[170px] rotate-[5deg] md:w-[260px]">
        <Parallax speed={-0.1}>
          <Polaroid tool="JS" category="Development" rotate={5} src="/img/javascript.jpg" href="https://stepik.org/a/130424" />
          <p className="label mt-2 text-center">JavaScript</p>
        </Parallax>
      </div>
      <div className="absolute bottom-[6%] left-[34%] w-[160px] rotate-[3deg] md:w-[240px]">
        <Parallax speed={0.16}>
          <Polaroid tool="AI" category="AI" rotate={3} src="/img/ai-engineer.jpg" href="https://stepik.org/a/270065" />
          <p className="label mt-2 text-center">Engineer AI</p>
        </Parallax>
      </div>
    </section>
  );
}
