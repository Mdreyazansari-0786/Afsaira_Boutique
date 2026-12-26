# AFSAIRA Boutique & Fashion Designer

Website for AFSAIRA. Next.js (App Router), TypeScript, Tailwind CSS, GSAP, Motion, Firebase and Cloudinary.

## Run it

Needs Node.js 22 or newer.

```bash
npm install
npm run dev      # http://localhost:3000
npm run check    # lint, type check and production build
```

### See it with sample data

```bash
npm run demo
```

This opens the whole website at http://localhost:3000 with an invented customer, a quotation to answer and an order in progress. It needs Java 21 or newer, uses no real account, and forgets everything when you stop it. The sign-in details are printed when it starts.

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
| Accounts and tracking: wording and pictures | `src/content/account.ts` |
| Names of enquiry, order and appointment stages | `src/lib/orders/stages.ts` |
| Colours and text sizes | top of `src/app/globals.css` |

Missing contact details show as "To be added" until they are filled in.

## How it fits together

- `src/app`: pages.
- `src/components/home`: one file per homepage section.
- `src/components/three-d`: the turning gold logo (`emblem`), the ring of photographs in the hero (`photo-ring`), the floating photographs (`photo-stack`) and an order's progress (`stage-flow`). They use CSS 3D, so they work without WebGL. Change the hero pictures in `src/content/home.ts` under `hero.photos`.
- `data-tilt` on an element makes it lean towards the pointer (`src/components/motion/tilt-effects.tsx`).
- `src/components/stitching`: the nine-step form. `src/lib/enquiry` holds its rules, shared by the browser and the server.
- `src/app/api/enquiries` and `src/lib/server`: receive, check and save enquiries.
- `src/components/account`, `src/app/account`: sign-in and the customer's pages. `src/lib/server/session.ts` decides who is signed in, and `src/lib/server/orders.ts` holds everything a customer may see or change.
- `firestore.rules`: who may read the database. Only staff may read it directly, and no browser may write to it.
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

## Open accounts and tracking

Until this is done, the account and tracking pages say that they are not open yet. Do the Firebase steps above first, then:

1. In the Firebase console, open Authentication > Sign-in method and switch on **Email/Password** only.
2. Under Authentication > Settings, keep email enumeration protection on, set a password policy of at least 8 characters, and add your website's address to the authorised domains.
3. Under Authentication > Templates, put AFSAIRA's name in the confirmation and password emails.
4. Copy the Web API key from Project settings > General into `FIREBASE_WEB_API_KEY`. This key is public by design.
5. Publish the database rules again (step 4 above). They changed in Phase 4.
6. Set `ACCOUNTS_OPEN=true` and restart.

Customers approve quotations here, but the staff screens for writing quotations, moving orders along and confirming appointments arrive with the admin dashboard in Phase 5. Open accounts to customers after that.

### Tests

```bash
npm run build
npm run test:backend
```

This checks the database rules, enquiries, accounts, quotations, tracking and appointments against local Firebase emulators, with a stand-in for Cloudinary. It needs Java 21 or newer and touches no real account.

## Policies are drafts

The four policies have not been reviewed by a lawyer. Text in `[[double brackets]]` is a decision AFSAIRA still has to make and shows on the site as "To confirm". To publish one, resolve every bracket, have it reviewed, then set `effectiveFrom`. This removes the draft notice and lets search engines list the page.

## Status

Built: foundation and homepage (Phase 1); About, collections, gallery, contact and draft policies (Phase 2); 3D design, custom stitching form and enquiry storage (Phase 3); customer accounts, quotation approval, order tracking and appointment requests (Phase 4). Not built yet: admin, payments, messaging and delivery. Nothing is collected until the form or accounts are opened as described above.

Before launch: replace placeholders, set `NEXT_PUBLIC_SITE_URL`, then set `SITE_INDEXABLE=true` so search engines can list the site.
