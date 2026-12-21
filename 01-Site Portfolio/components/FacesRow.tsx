const SHOTS = [
  {
    src: "https://images.pexels.com/photos/4050315/pexels-photo-4050315.jpeg?auto=compress&cs=tinysrgb&w=500",
    alt: "Desk with sketches and laptop",
  },
  {
    src: "/portrait.png",
    alt: "Dmitrii Fokeev portrait",
    pos: "47% 12%",
  },
  {
    src: "https://images.pexels.com/photos/196644/pexels-photo-196644.jpeg?auto=compress&cs=tinysrgb&w=500",
    alt: "Wireframing a website on paper",
  },
  {
    src: "https://images.pexels.com/photos/574071/pexels-photo-574071.jpeg?auto=compress&cs=tinysrgb&w=500",
    alt: "Writing code on a laptop",
  },
];

export function FacesRow() {
  return (
    <section className="sect container-edge">
      <div className="grid grid-cols-2 gap-6 md:grid-cols-4 md:gap-10">
        {SHOTS.map((s) => (
          <div
            key={s.src}
            className="aspect-square overflow-hidden rounded-full border border-[var(--color-line)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={s.src}
              alt={s.alt}
              loading="lazy"
              className="h-full w-full object-cover grayscale"
              style={s.pos ? { objectPosition: s.pos } : undefined}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
