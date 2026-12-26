# AFSAIRA Boutique & Fashion Designer

Website for AFSAIRA. Next.js (App Router), TypeScript, Tailwind CSS, GSAP, Motion, Firebase and Cloudinary.

## Run it

Needs Node.js 22 or newer.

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
| Custom stitching form: wording and pictures | `src/content/stitching-form.ts`, `src/content/garment-photos.ts` |
| Custom stitching form: choices, measurements and limits | `src/lib/enquiry/options.ts` |
| Policies | `src/content/policies.ts` |
| "Coming soon" pages | `src/config/upcoming.ts` |
| Colours and text sizes | top of `src/app/globals.css` |

Missing contact details show as "To be added" until they are filled in.

## How it fits together

- `src/app`: pages. `[...slug]` serves the "coming soon" pages; a real page at the same address replaces it automatically.
- `src/components/home`: one file per homepage section.
- `src/components/three-d`: the turning gold logo (`emblem`), the ring of photographs in the hero (`photo-ring`) and the floating photographs (`photo-stack`). They use CSS 3D, so they work without WebGL. Change the hero pictures in `src/content/home.ts` under `hero.photos`.
- `data-tilt` on an element makes it lean towards the pointer (`src/components/motion/tilt-effects.tsx`).
- `src/components/stitching`: the nine-step form. `src/lib/enquiry` holds its rules, shared by the browser and the server.
- `src/app/api/enquiries` and `src/lib/server`: receive, check and save enquiries.
- `firestore.rules`: who may read the database. No browser may write to it.
- `src/components/three/silk.ts`, `home/hero-silk.tsx`: the 3D cloth. Not shown at present; kept for a possible later section.
- `src/components/motion/scroll-effects.tsx`: every scroll effect, switched on with `data-*` attributes.

All pictures in `src/assets/photos` are free stock photographs, listed in `src/assets/photos/CREDITS.md`. They are not AFSAIRA's work and are labelled as samples on the site. Replace them with AFSAIRA's own photographs before launch; the stock licences do not include permission from the people pictured.

## Open the custom stitching form

Until this is done the form can be viewed but not sent, and it says so.

1. **Firebase**: create a project, then a Firestore database in production mode (Mumbai, `asia-south1`, is closest). Under Project settings > Service accounts, generate a private key.
2. **Cloudinary**: create an account and copy the `CLOUDINARY_URL` from API Keys.
3. Put the values in `.env.local`, and in your hosting provider's settings when you deploy. Never commit them or send them in a chat.
4. Publish the database rules:

   ```bash
   npx firebase-tools@15 login
   npx firebase-tools@15 deploy --only firestore --project YOUR_PROJECT_ID
   ```

5. Finish and publish the Privacy Policy (see below), because customers agree to it when they send the form.
6. Set `ENQUIRIES_OPEN=true` and restart. Send one test enquiry and check it in the Firebase console under `enquiries`.

Pictures are stored privately in Cloudinary under `afsaira/enquiries`. Each visitor can send five enquiries an hour, counted by the address the hosting provider reports in `X-Forwarded-For`; if you host behind your own proxy, make sure it replaces that header instead of adding to it. There is no email or WhatsApp alert yet, so check the console for new enquiries.

### Tests

```bash
npm run build
npm run test:backend
```

This checks the database rules and the enquiry API against a local Firestore emulator, with a stand-in for Cloudinary. It needs Java 21 or newer and touches no real account.

## Policies are drafts

The four policies have not been reviewed by a lawyer. Text in `[[double brackets]]` is a decision AFSAIRA still has to make and shows on the site as "To confirm". To publish one, resolve every bracket, have it reviewed, then set `effectiveFrom`. This removes the draft notice and lets search engines list the page.

## Status

Built: foundation and homepage (Phase 1); About, collections, gallery, contact and draft policies (Phase 2); 3D design, custom stitching form and enquiry storage (Phase 3). Not built yet: accounts, admin, payments, messaging and delivery. Nothing is collected until the custom stitching form is opened as described above.

Before launch: replace placeholders, set `NEXT_PUBLIC_SITE_URL`, then set `SITE_INDEXABLE=true` so search engines can list the site.
