import { CourseCover } from "./CourseCover";
import type { Category } from "@/lib/courses";

/** White-framed rotated snapshot holding a course cover. */
export function Polaroid({
  tool,
  category,
  caption,
  rotate = 0,
  className = "",
  src,
  href,
}: {
  tool: string;
  category: Category;
  caption?: string;
  rotate?: number;
  className?: string;
  /** real cover image; generated tile when absent */
  src?: string;
  /** external course page; wraps the snapshot in a link when present */
  href?: string;
}) {
  const figure = (
    <figure
      className={`polaroid ${className}`}
      style={{ "--rot": `${rotate}deg` } as React.CSSProperties}
    >
      <CourseCover tool={tool} category={category} src={src} alt={caption} />
      {caption && (
        <figcaption className="label mt-2 text-center !text-[0.56rem]">
          {caption}
        </figcaption>
      )}
    </figure>
  );

  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="focus-ring block"
        aria-label={caption ?? `${tool} course`}
      >
        {figure}
      </a>
    );
  }
  return figure;
}
