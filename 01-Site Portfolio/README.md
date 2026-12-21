# Dmitrii Fokeev — Instructor Portfolio

A one-page editorial portfolio for an online-course instructor (web design,
web development & AI). Built in the scrapbook-editorial style: full-bleed
grotesque masthead, scroll-driven timeline, tossed-in polaroids, and a
loader → square-reveal → letter-cascade intro sequence.

## Stack

- **Next.js** (App Router) + **TypeScript**
- **Tailwind CSS v4**
- Fonts: Anton (display), Instrument Serif, Lora, Geist Mono
- No animation libraries — all motion is hand-rolled with `requestAnimationFrame`
  and CSS, and respects `prefers-reduced-motion`.

## Develop

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
```

## Structure

- `app/` — layout, page, global styles & design tokens
- `components/` — one file per section + animation primitives
  (`Parallax`, `Magnetic`, `Reveal`, `PageLoader`, `TitleScale`, …)
- `lib/courses.ts` — course catalog data
- `public/img/` — course cover images
