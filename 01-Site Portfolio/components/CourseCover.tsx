import type { Category } from "@/lib/courses";

/** Per-tool cover gradient + ink color. Mirrors the app-icon tiles of the real
 *  catalog without depending on external image assets. */
const TOOL_THEME: Record<
  string,
  { from: string; to: string; ink?: string }
> = {
  Figma: { from: "#7C5CFF", to: "#3D25A8" },
  AI: { from: "#10B981", to: "#0A6E4E" },
  LLM: { from: "#0FB8B0", to: "#0A5560" },
  Ps: { from: "#2D6BFF", to: "#081F5C" },
  Ae: { from: "#8A5BFF", to: "#2A1466" },
  Pr: { from: "#7C4BFF", to: "#2B1178" },
  JS: { from: "#F5B400", to: "#B4560A", ink: "#1a1300" },
  Wf: { from: "#2C6BFF", to: "#123A8F" },
  Tilda: { from: "#2A2E3C", to: "#08090F" },
  WP: { from: "#2A7BD6", to: "#123F6C" },
  UX: { from: "#6D5BE6", to: "#33228F" },
  Theory: { from: "#E1495B", to: "#7A1530" },
  Motion: { from: "#B14BFF", to: "#4A1078" },
  Ai: { from: "#FF9A3C", to: "#8A3A00", ink: "#1a0d00" },
  React: { from: "#38BDF8", to: "#0E5A80" },
  Code: { from: "#3B82F6", to: "#13315C" },
};

const CATEGORY_FALLBACK: Record<Category, { from: string; to: string }> = {
  Design: { from: "#7C5CFF", to: "#3D25A8" },
  Development: { from: "#2C6BFF", to: "#123A8F" },
  AI: { from: "#10B981", to: "#0A6E4E" },
  Adobe: { from: "#7C4BFF", to: "#2B1178" },
};

export function CourseCover({
  tool,
  category,
  src,
  alt,
}: {
  tool: string;
  category: Category;
  /** real cover image; the generated tile is used when absent */
  src?: string;
  alt?: string;
}) {
  if (src) {
    return (
      <div className="relative aspect-[16/9] w-full overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt ?? `${tool} course cover`}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  const theme = TOOL_THEME[tool] ?? CATEGORY_FALLBACK[category];
  const ink = theme.ink ?? "#ffffff";

  return (
    <div
      className="relative aspect-[16/10] w-full overflow-hidden"
      style={{
        background: `radial-gradient(120% 120% at 15% 0%, ${theme.from} 0%, ${theme.to} 78%)`,
      }}
      aria-hidden="true"
    >
      {/* dotted texture */}
      <div
        className="absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            "radial-gradient(currentColor 1px, transparent 1px)",
          backgroundSize: "16px 16px",
          color: ink,
        }}
      />
      {/* diagonal sheen */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(115deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0) 42%)",
        }}
      />
      {/* tool wordmark */}
      <div className="absolute inset-0 flex items-center justify-between px-6">
        <span
          className="font-display font-extrabold leading-none tracking-tight"
          style={{
            color: ink,
            fontSize: tool.length > 4 ? "1.9rem" : "3rem",
          }}
        >
          {tool}
        </span>
        <span
          className="font-mono text-[0.62rem] uppercase tracking-[0.22em] opacity-70"
          style={{ color: ink, writingMode: "vertical-rl" }}
        >
          {category}
        </span>
      </div>
    </div>
  );
}
