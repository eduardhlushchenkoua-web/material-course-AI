/** Arched sticker title — serif text on a thick colored outline, bent along
 *  a curve, like the project-name stickers in the reference site. */
export function ArcTitle({
  text,
  color = "#a08c4f",
  className = "",
}: {
  text: string;
  color?: string;
  className?: string;
}) {
  const id = `arc-${text.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <svg
      viewBox="0 0 420 130"
      className={className}
      aria-hidden="true"
      style={{ overflow: "visible" }}
    >
      <defs>
        <path id={id} d="M 18 116 Q 210 -6 402 116" fill="none" />
      </defs>
      <text
        fill="#ffffff"
        stroke={color}
        strokeWidth="17"
        strokeLinejoin="round"
        style={{
          paintOrder: "stroke",
          fontFamily: "var(--font-serif)",
          fontSize: "46px",
          letterSpacing: "0.12em",
        }}
      >
        <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
          {text}
        </textPath>
      </text>
    </svg>
  );
}
