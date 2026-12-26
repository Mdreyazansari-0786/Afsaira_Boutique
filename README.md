# AFSAIRA Boutique & Fashion Designer

Website for AFSAIRA. Next.js (App Router), TypeScript, Tailwind CSS, GSAP, Motion, Firebase, Cloudinary, Razorpay, Resend, WhatsApp and Shiprocket.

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

This opens the whole website at http://localhost:3000 with an invented customer, a quotation to answer, orders at every stage and an owner who can open the admin area. It needs Java 21 or newer, uses no real account, and forgets everything when you stop it. The sign-in details are printed when it starts, and so are the emails it would send. Payments, messages and couriers go to stand-ins on your computer that say what they are: no money, message or parcel moves.

Copy `.env.example` to `.env.local` to change settings. Never commit real keys.

## Change things without touching layout

| To change | Edit |
|---|---|
| Phone, WhatsApp, email, address, hours, Instagram, names | `src/config/site.ts` |
| Homepage text and pictures | `src/content/home.ts` |
| Menu and footer links | `src/config/navigation.ts` |
| Collection pages and garments | `src/content/collections.ts`, `src/content/garments.ts` |
| Gallery and catalogue | on the website, under `/admin`. The samples are in `src/content/gallery.ts` |
| About and Contact text | `src/content/pages.ts` |
| Custom stitching form: wording and pictures | `src/content/stitching-form.ts`, `src/content/garment-photos.ts` |
| Custom stitching form: choices, measurements and limits | `src/lib/enquiry/options.ts` |
| Policies | `src/content/policies.ts` |
| Accounts and tracking: wording and pictures | `src/content/account.ts` |
| Wording of automatic emails and WhatsApp messages | `src/content/messages.ts` |
| Staff areas and the admin menu | `src/lib/admin/areas.ts` |
| Names of enquiry, order and appointment stages, delivery and payment methods | `src/lib/orders/stages.ts` |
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
- `src/app/admin`, `src/components/admin`: the staff area. `src/lib/server/admin/staff.ts` decides who may open what, on every request. Every change goes through `src/app/api/admin/actions/route.ts`, which lists each action with the access it needs, and is checked by `src/lib/admin/shapes.ts`.
- `src/lib/server/settings.ts`: which outside services are switched on. Each stays off until its own switch and every key it needs are set.
- `src/lib/server/payments.ts`, `razorpay.ts`: online payment. The amount comes from the order, and only Razorpay's own word counts as money received.
- `src/lib/server/messages`: a message is written to the database together with the change it is about, then sent, and tried again if that fails.
- `src/lib/server/parcels.ts`, `shiprocket.ts`: comparing and booking couriers. Each step is saved, so a repeat never books twice.
- `src/app/api/hooks`: where Razorpay, WhatsApp and Shiprocket report news. `src/app/api/cron`: the scheduled job.
- `src/proxy.ts`: tells browsers which other websites our pages may use.
- `src/lib/server/showcase.ts`: the gallery and catalogue. Public pages are rebuilt after each change.
- `firestore.rules`: no browser may read or write the database, staff included. Everything goes through the server.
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

Pictures are stored privately in Cloudinary under `afsaira/enquiries`. Each visitor can send five enquiries an hour, counted by the address the hosting provider reports in `X-Forwarded-For`; if you host behind your own proxy, make sure it replaces that header instead of adding to it. Until email alerts are on, check `/admin` for new enquiries.

## Open accounts and tracking

Until this is done, the account and tracking pages say that they are not open yet. Do the Firebase steps above first, then:

1. In the Firebase console, open Authentication > Sign-in method and switch on **Email/Password** only.
2. Under Authentication > Settings, keep email enumeration protection on, set a password policy of at least 8 characters, and add your website's address to the authorised domains.
3. Under Authentication > Templates, put AFSAIRA's name in the confirmation and password emails.
4. Copy the Web API key from Project settings > General into `FIREBASE_WEB_API_KEY`. This key is public by design.
5. Publish the database rules and indexes again (step 4 above). Both changed in Phases 5 and 6, and the admin lists stay empty or show an error until the indexes are ready, which can take a few minutes.
6. Set `ACCOUNTS_OPEN=true` and restart.

## Open the admin area

It uses the same accounts as customers, so do the steps above first.

1. The owner creates an account on the website and opens the link in the confirmation email.
2. On your own computer, with the Firebase values in `.env.local`, run this once:

   ```bash
   npm run make-owner -- owner@example.com
   ```

3. The owner signs in and opens `/admin`. Further staff are added there, under Staff, by the email of their own confirmed account.

| Access | Opens |
|---|---|
| Enquiries | Enquiries, quotations, measurements, appointments, customers |
| Orders | Orders, production, delivery, and what the workroom needs to make each outfit |
| Money | Payments, reports, starting an order without its advance |
| Website | Gallery and catalogue |
| Owner | Everything, plus staff access and the usual quotation terms |

Staff enter their password again after 12 hours, and lose access the moment an owner takes it away. Every change is listed under Staff > Recent changes. Ask staff to use long passwords of their own; a second sign-in step is not built yet.

Good to know:

- Only a customer can approve a quotation. Staff cannot do it for them.
- Work starts once the advance has been recorded, unless someone with Money access allows it earlier.
- Payments you record are notes of money you have really received. Online payments and refunds appear by themselves and cannot be crossed out. A wrong entry of your own is crossed out with a reason, never deleted.
- While automatic messages are off, nothing is sent by itself. The WhatsApp links always work: they open a chat with the words ready, and you press send.
- Under Messages you see what was sent, what failed and why, and can send it again.
- Gallery and catalogue pictures are public in Cloudinary under `afsaira/gallery` and `afsaira/products`.

## Go live

`/admin/setup` shows the owner what is connected, what is missing, the webhook addresses and the WhatsApp wording to submit. Do these in order. Each one can wait: the website works without it.

Enter keys only in your hosting provider's settings, then restart or deploy again.

### 1. Hosting

The host must run Node.js 22 or newer and use https. Set `NEXT_PUBLIC_SITE_URL` to your real address before building, because it is built into the pages. Then do the three sections above.

### 2. The scheduled job

It tries failed messages again and looks up payments and parcels whose news never arrived. Make up a long random `CRON_SECRET`, then have your host, or a free service such as cron-job.org, call this every 5 to 10 minutes:

```bash
curl -H "Authorization: Bearer YOUR_CRON_SECRET" https://YOUR-WEBSITE/api/cron
```

### 3. Email

1. Create an account at Resend and verify your domain there.
2. Fill in `RESEND_API_KEY`, `EMAIL_FROM` and `STAFF_ALERT_EMAILS`, and set `MESSAGES_OPEN=true`.
3. Send yourself a test enquiry, then look under Messages in the admin area.

### 4. Online payment

1. Create a Razorpay account and finish its business checks (KYC).
2. Add a webhook to `https://YOUR-WEBSITE/api/hooks/payments` with a secret you make up, for the events `payment.authorized`, `payment.captured`, `order.paid` and `refund.processed`.
3. First use test keys with `PAYMENTS_OPEN=test`, on a copy of the website with its own Firebase project: a test payment marks an order as paid. Pay an advance, close the window during a payment, and make a refund.
4. Then use live keys, with a webhook made in live mode, and `PAYMENTS_OPEN=true`. Pay one small real order yourself and refund it.

Refunds are made in the Razorpay dashboard. To stop online payments, set `PAYMENTS_OPEN=false` but leave the keys in place, so that money already on its way is still recorded.

### 5. Couriers

1. In Shiprocket, save your pickup address, fill the wallet, and create an API user with access to orders, shipments and courier.
2. Fill in the `SHIPROCKET_` settings and set `COURIER_OPEN=true`.
3. Under Settings > API > Webhooks, add `https://YOUR-WEBSITE/api/hooks/parcels` with `SHIPROCKET_WEBHOOK_KEY` as the token.
4. Shiprocket has no test mode. Try it with one real parcel, and cancel it if you do not want to send it.

### 6. WhatsApp

1. Set up the WhatsApp Business Platform in Meta Business Suite. The number you connect there may stop working in the normal WhatsApp app, so consider a separate one.
2. Create the templates listed under `/admin/setup`, word for word, and wait until Meta approves them.
3. Fill in the `WHATSAPP_` settings. Use a permanent system user token, because the one Meta shows first ends after a day.
4. Add a webhook to `https://YOUR-WEBSITE/api/hooks/whatsapp` with your `WHATSAPP_VERIFY_TOKEN`, for the field `messages`.

Only customers who ticked the box, or switched it on in their account, get WhatsApp messages. Replying STOP ends them. Other replies reach you as an email alert.

### 7. n8n (optional)

Add a Webhook node that accepts POST and checks the header `X-Afsaira-Key`. Put its address and that key in `N8N_WEBHOOK_URL` and `N8N_WEBHOOK_SECRET`. It gets the event, reference, garment and a link to the admin area, and no personal details.

### 8. Last checks

- `/admin/setup` has nothing left under "Before launch", and a lawyer has read the policies.
- Your own photographs have replaced the samples.
- Someone has gone from enquiry to delivery once on the real website.
- Then set `SITE_INDEXABLE=true`.

### Tests

```bash
npm run build
npm run test:backend
```

This checks the database rules, enquiries, accounts, quotations, tracking, appointments, the admin area, payments, messages and couriers against local Firebase emulators, with stand-ins for every other service. It needs Java 21 or newer and touches no real account.

## Policies are drafts

The four policies have not been reviewed by a lawyer. Text in `[[double brackets]]` is a decision AFSAIRA still has to make and shows on the site as "To confirm". To publish one, resolve every bracket, have it reviewed, then set `effectiveFrom`. This removes the draft notice and lets search engines list the page.

## Status

Built: foundation and homepage (Phase 1); About, collections, gallery, contact and draft policies (Phase 2); 3D design, custom stitching form and enquiry storage (Phase 3); customer accounts, quotation approval, order tracking and appointment requests (Phase 4); admin area (Phase 5); online payment, automatic messages, courier booking and launch preparation (Phase 6).

Not ready for customers yet. Payments, messages and couriers have been tested only against stand-ins, never with real accounts. Follow "Go live" above, and test each service with its real account, before opening it.
