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
| Collection pages and garments | `src/content/collections.ts`, `src/content/garments.ts` |
| Gallery pictures | `src/content/gallery.ts` |
| About and Contact text | `src/content/pages.ts` |
| Policies | `src/content/policies.ts` |
| "Coming soon" pages | `src/config/upcoming.ts` |
| Colours and text sizes | top of `src/app/globals.css` |

Missing contact details show as "To be added" until they are filled in.

## How it fits together

- `src/app`: pages. `[...slug]` serves the "coming soon" pages; a real page at the same address replaces it automatically.
- `src/components/home`: one file per homepage section.
- `src/components/home/hero.tsx`: the homepage photograph and headline. Change the picture in `src/content/home.ts` under `hero.photo`.
- `src/components/three/silk.ts`, `home/hero-silk.tsx`: the 3D cloth. Not shown at present; kept for a possible later section.
- `src/components/motion/scroll-effects.tsx`: every scroll effect, switched on with `data-*` attributes.

The fabric pictures in `src/assets/silk` were rendered from the same cloth. They are placeholders for photographs of AFSAIRA's own work.

`src/assets/photos/hero-lehenga.webp` is a stock photograph by [Simran Sood](https://unsplash.com/photos/a-woman-in-a-red-and-gold-lehenga-0XS_oZrq5HM), used under the Unsplash License. It is not AFSAIRA's work and is labelled as a sample. That licence does not cover the rights of the person pictured, so replace it, or get the model's permission, before launch.

## Policies are drafts

The four policies have not been reviewed by a lawyer. Text in `[[double brackets]]` is a decision AFSAIRA still has to make and shows on the site as "To confirm". To publish one, resolve every bracket, have it reviewed, then set `effectiveFrom`. This removes the draft notice and lets search engines list the page.

## Status

Built: foundation and homepage (Phase 1); About, collections, gallery, contact and draft policies (Phase 2). Not built yet: the custom stitching form, accounts, admin, payments, messaging and delivery. Nothing on the site collects or stores customer data.

Before launch: replace placeholders, set `NEXT_PUBLIC_SITE_URL`, then set `SITE_INDEXABLE=true` so search engines can list the site.
