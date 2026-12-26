# AFSAIRA Boutique & Fashion Designer

Website for AFSAIRA. Next.js (App Router), TypeScript, Tailwind CSS, Three.js, GSAP and Motion.

## Run it

Needs Node.js 20.9 or newer.

```bash
npm install
npm run dev      # http://localhost:3000
npm run check    # lint, type check and production build
```

Copy `.env.example` to `.env.local` to change settings. Never commit real keys.

## Change things without touching layout

| To change | Edit |
|---|---|
| Phone, WhatsApp, email, address, hours, Instagram, names | `src/config/site.ts` |
| Homepage text and pictures | `src/content/home.ts` |
| Menu and footer links | `src/config/navigation.ts` |
| "Coming soon" pages | `src/config/upcoming.ts` |
| Colours and text sizes | top of `src/app/globals.css` |

Missing contact details show as "To be added" until they are filled in.

## How it fits together

- `src/app`: pages. `[...slug]` serves the "coming soon" pages; a real page at the same address replaces it automatically.
- `src/components/home`: one file per homepage section.
- `src/components/three/silk.ts`: the 3D cloth, generated in code. `home/hero-silk.tsx` shows a still picture first and switches to live 3D only on devices that can run it smoothly.
- `src/components/motion/scroll-effects.tsx`: every scroll effect, switched on with `data-*` attributes.

The fabric pictures in `src/assets/silk` were rendered from the same cloth. They are placeholders for photographs of AFSAIRA's own work.

## Status

Phase 1 (foundation and homepage) is built. Not built yet: content pages and policies, the custom stitching form, accounts, admin, payments, messaging and delivery. Nothing on the site collects or stores customer data.

Before launch: replace placeholders, set `NEXT_PUBLIC_SITE_URL`, then set `SITE_INDEXABLE=true` so search engines can list the site.
