# AFSAIRA Boutique & Fashion Designer

Shop and custom stitching website for AFSAIRA. Next.js (App Router), TypeScript, Tailwind CSS, Three.js, GSAP, Motion, Firebase, Cloudinary, Razorpay, Resend, WhatsApp and Shiprocket.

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

This opens the whole website at http://localhost:3000 with an invented customer, three pieces for sale with invented prices and stock, appointments, a quotation to answer, orders at every stage and an owner who can open the admin area. It needs Java 21 or newer, uses no real account, and forgets everything when you stop it. The sign-in details are printed when it starts, and so are the emails it would send. Payments, messages and couriers go to stand-ins on your computer that say what they are: no money, message or parcel moves.

Copy `.env.example` to `.env.local` to change settings. Never commit real keys.

### Use your real Firebase and Cloudinary

`npm run dev` knows nothing about `.env.live`, so bookings, accounts and the shop stay closed on your computer until you run this once in the project folder:

```bash
npm run open-website
```

It checks the accounts in `.env.live` (see [Go live](#go-live), step 4), publishes `firestore.rules` if strangers could read the database, saves and removes a trial record, and only then opens bookings and accounts. A shop whose settings were never saved is opened with cash on delivery and free delivery in Delhi NCR. It also writes `.env.local`, so start `npm run dev` again afterwards. From then on, what you book on your computer is saved in the real database.

## What the owner changes on the website itself

No code is needed for these. Sign in and open `/admin`.

| To change | Open |
|---|---|
| Products: pictures, prices, sale prices, sizes, colours, stock, featured, new | Products |
| Gallery pictures, captions, order, and how fast the slideshow turns | Gallery |
| Campaign film, still picture, homepage words, banner, and which sections show in which order | Homepage |
| Days and times for appointments, days off, how many at once | Availability |
| Phone, WhatsApp, email, address, opening hours, Instagram, map | Store and shop |
| Whether the shop takes orders, cash on delivery, delivery fee, where you deliver, service areas | Store and shop |
| Which automatic messages go out | Store and shop |

Products, gallery and homepage start with sample photographs. Samples have no price and cannot be bought, and a line on the page says that they are samples. The samples in the shop disappear when the first product is published.

## Change things in the code

| To change | Edit |
|---|---|
| Names of the brand, designer and owner | `src/config/site.ts` |
| Homepage pictures and the words below the opening | `src/content/home.ts` |
| Menu and footer links | `src/config/navigation.ts` |
| Shop categories and garments | `src/content/categories.ts`, `src/content/garments.ts` |
| Sample pictures | `src/content/sample-products.ts`, `src/content/gallery.ts` |
| About and Contact: wording, pictures, your story and portraits | `src/content/pages.ts` |
| Booking form: wording and pictures | `src/content/booking.ts`, `src/content/garment-photos.ts` |
| Booking form: choices and limits | `src/lib/booking`, `src/lib/enquiry/options.ts` |
| Policies | `src/content/policies.ts` |
| Accounts and tracking: wording and pictures | `src/content/account.ts` |
| Wording of automatic emails and WhatsApp messages | `src/content/messages.ts` |
| Staff areas and the admin menu | `src/lib/admin/areas.ts` |
| Names of enquiry, order and appointment stages, delivery and payment methods | `src/lib/orders/stages.ts` |
| Colours, text sizes, spacing and speeds | `src/styles/tokens.css` |

Missing contact details show as "To be added" until they are filled in. So do your story (`story`) and the two portraits (`portraits`) on the About page: write only what is true, and take the "Portrait to be added" label out of `src/app/about/page.tsx` when the portraits are in.

## Design system

Every page is built from the same parts. To see them all, run `npm run dev` and open <http://localhost:3000/design-system>. That page does not exist on the live website.

- **Colours**: `src/styles/tokens.css` holds the brand colours and what each is used for in the Ivory theme (the default), the Espresso theme and the coloured bands. The rhythm: espresso `#211916` for campaign and gallery, warm ivory `#F7F3EB` for shopping, royal wine `#45121F` for the brand's story and blush `#F3E1DC` in between. Champagne `#D6BD91` and antique gold `#B99A64` are accents, never small text on a light background. `src/config/palette.ts` repeats the brand colours for emails and the payment window.
- **Type**: Cormorant Garamond for headings (`display-1`, `display-2`, `display-3`), Manrope for everything else (`lead`, `caption`).
- **Space**: `py-section`, `py-band`, `pt-page`, `mt-head` and `gap-x-column` grow smoothly from phone to wide screen. `wrap` sets the edges of the page.
- **Parts**, in `src/components/ui`: `Button`, `ButtonLink`, `TextLink`, `TextButton`, `IconButton`, `Badge`, `Notice`, `Section`, `SectionHeading`, `PageHeading`, `PhotoFrame`, `PhotoCard`, `FramedCard`, `EmptyState`, `Waiting`, `Field`, `SelectField`, `Checkbox` and `ChoiceCard`. Their look is in `src/styles/components.css`.
- **Openings**: `SplitPage` in `src/components/layout` sets a page's first words beside a tall photograph, `Breadcrumbs` shows where the page sits, and `NextPage` leads on to the next one.
- **Theme**: `src/lib/theme.ts` changes and remembers it. `src/lib/head-script.ts` applies it before the page appears.
- **Logo**: made from the supplied artwork in `src/assets/logo.webp`, unchanged.

`tests/design-system.test.mjs` fails if text becomes hard to read in any theme, if the two colour files disagree, or if a page brings its own colours or rounded corners.

## How it fits together

- `src/app`: pages.
- `src/components/home`: one file per homepage section.
- `src/components/three-d`: the turning gold logo (`emblem`), the floating photographs (`photo-stack`) and an order's progress (`stage-flow`) use CSS 3D, so they work without WebGL. `silk` is flowing cloth and `sequins` are the sequins drifting over the opening film, both in WebGL (React Three Fiber). They are fetched only when they are near the screen and the page has settled, stopped when it is out of sight and thrown away afterwards. Phones, slow devices, devices without a graphics card, and visitors who asked for less movement or data see a still picture of the silk and no sequins.
- `src/lib/turning.ts`: pictures that go on by themselves, used by the gallery slideshow and the pieces in the opening. They never wait for the mouse or a click. Only the button that keyboard users find stops them.
- `src/components/shop/product-tile.tsx` with `.product-grid`: the one product card. Use both for every list of products, so that cards have the same size on all pages.
- `data-tilt` on an element makes it lean towards the pointer (`src/components/motion/tilt-effects.tsx`).
- `src/components/shop`, `src/lib/shop`: shop, bag, wishlist and checkout. The bag and the wishlist stay in the visitor's browser and hold no prices. `src/lib/server/shop.ts` prices every order itself and takes the pieces from the stock in one step, so the last one is sold once.
- `src/components/booking`, `src/lib/booking`, `src/lib/server/bookings.ts`: the three-step booking form, the free times, and every change to an appointment. No body measurement is asked for or accepted.
- `src/lib/settings.ts`, `src/lib/server/site-settings.ts`: what the owner sets in the admin area.
- `src/app/api/enquiries/pictures`: reference pictures. They arrive one by one at `src/app/api/enquiries/pictures` and are kept by `src/lib/server/uploads.ts`: privately, and for a day only unless an enquiry uses them.
- `src/lib/server/upload-permit.ts`: lets one browser upload after the customer agrees. `measurements.ts`: finds and deletes measurement records from the earlier form when somebody's information is deleted.
- `src/components/account`, `src/app/account`: sign-in and the customer's pages. `src/lib/server/session.ts` decides who is signed in, and `src/lib/server/orders.ts` holds everything a customer may see or change.
- `src/app/admin`, `src/components/admin`: the staff area. `src/lib/server/admin/staff.ts` decides who may open what, on every request. Every change goes through `src/app/api/admin/actions/route.ts`, which lists each action with the access it needs, and is checked by `src/lib/admin/shapes.ts`.
- `src/lib/server/settings.ts`: which outside services are switched on. Each stays off until its own switch and every key it needs are set.
- `src/lib/server/payments.ts`, `refunds.ts`: online payments. The amount comes from the order, and only Razorpay's own word counts as money received or given back. `razorpay.ts` holds the calls to Razorpay, `webhook-log.ts` remembers which of its news was dealt with, and `receipts.ts` reads payments back for lists and receipts.
- `src/lib/server/messages`: a message is written to the database together with the change it is about, then sent, and tried again if that fails.
- `src/lib/server/parcels.ts`, `shiprocket.ts`: comparing and booking couriers. Each step is saved, so a repeat never books twice.
- `src/app/api/hooks`: where Razorpay, WhatsApp and Shiprocket report news. `src/app/api/cron`: the scheduled job.
- `src/proxy.ts`: tells browsers which other websites our pages may use.
- `src/lib/server/showcase.ts`: products and the gallery. Public pages are rebuilt after each change.
- `firestore.rules`: no browser may read or write the database, staff included. Everything goes through the server. [docs/DATA-MODEL.md](docs/DATA-MODEL.md) lists every collection, its fields, and who may reach it.
- `src/components/motion/film.tsx`: the films. A still picture shows first; the film is fetched after the page has loaded, plays only while it is on the screen, and stays a picture for visitors who prefer less movement or save data. Phones get a smaller, upright film. While films run, the button that stops them shows itself only to people who use a keyboard.
- **AFSAIRA's own campaign film**: upload it under Admin > Homepage. Or replace `public/videos/afsaira-fashion-campaign.mp4` (1920 × 1080), `afsaira-fashion-campaign-mobile.mp4` (720 × 1280) and their stills in `public/images`. Silent MP4 (H.264), 10 to 20 seconds, under about 7 MB and 3.5 MB. The films there now are stock and are marked "Sample film".
- `src/styles/home.css`: the layout of the homepage, section by section.
- `src/components/motion/scroll-effects.tsx`: every scroll effect, switched on with `data-*` attributes.

All pictures in `src/assets/photos` and `src/assets/products` are free stock photographs, listed in `src/assets/photos/CREDITS.md`. They are not AFSAIRA's work and are labelled as samples on the site. Replace them with AFSAIRA's own photographs before launch; the stock licences do not include permission from the people pictured.

## Open the shop

The shop takes orders only when all of this is true. Until then visitors can look, and the page says that nothing can be bought.

Your pieces go online under Admin > Products: add a photograph, then its price, sizes and stock, and press "Put on the website".

1. Accounts are open ([Go live](#go-live), steps 1 to 6), because an order belongs to an account.
2. At least one product with a price, a size and counted stock is published under Products.
3. Razorpay is connected (step 8), or you allow cash on delivery under Store and shop.
4. "The shop takes orders" is ticked under Store and shop, after the policies are in force.

How an order goes: bag → address → payment → confirmed → packed → on its way → delivered. An order paid online is confirmed only when Razorpay tells our server that the money is there. Its pieces are kept for 40 minutes; if no payment arrives they go back on sale. A cash order needs a confirmed email address and stays unpaid until somebody with Money access records the cash.

## Open the custom stitching form

Until this is done the form can be viewed but not sent, and it says so.

Follow steps 1 to 5 under [Go live](#go-live), then:

1. Finish and publish the Privacy Policy (see below), because customers agree to it when they send the form.
2. Fill in the store's address under Store and shop, and the times under Availability. A store visit cannot be confirmed without an address.
3. Run `npm run open-website`, or set `ENQUIRIES_OPEN=true` yourself, and deploy again with the new settings. Send one test booking and check that it appears in `/admin`.

How a booking goes: the customer chooses a visit to the store or a home appointment, a free day and time, the outfit and a design, and leaves name, mobile number and email. The time is held, but the appointment is **Pending** until staff confirm it. Staff can also propose another time, which counts once the customer accepts it. Statuses: Pending, Confirmed, Reschedule requested, Completed, Cancelled.

Pictures are stored privately in Cloudinary under `afsaira/enquiries`. Those whose booking is never sent are deleted after a day by the scheduled job, and whenever another picture arrives. Each visitor can send five bookings and 40 pictures an hour, and one mobile number can send six bookings a day. The same answers sent twice within a day count as one. Visitors are counted by the address the hosting provider reports in `X-Forwarded-For`; if you host behind your own proxy, make sure it replaces that header instead of adding to it. Until email alerts are on, check `/admin` for new bookings.

## Open accounts and tracking

Until this is done, the account and tracking pages say that they are not open yet. It needs `ACCOUNTS_OPEN=true` and steps 1 to 5 under [Go live](#go-live). The Web API key is public by design; every other key is secret.

## Open the admin area

It uses the same accounts as customers. Step 6 under [Go live](#go-live) gives the owner access. Further staff are added in `/admin`, under Staff, by the email of their own confirmed account.

| Access | Opens |
|---|---|
| Enquiries | Stitching requests, quotations, appointments, availability, questions, customers |
| Orders | Orders, production, quality check, delivery, and what the workroom needs to make each outfit |
| Money | Payments, reports, starting an order without its advance, letting an outfit leave before its balance |
| Website | Products and stock, gallery, homepage |
| Owner | Everything, plus store and shop settings, service areas, which messages go out, staff access and the usual quotation terms |

Staff enter their password again after 12 hours, and lose access the moment an owner takes it away. Every change is listed under Staff > Recent changes, and in the history of its enquiry or order. Ask staff to use long passwords of their own; a second sign-in step is not built yet.

Every stitching request and its order stands at one step, and the overview counts how many are at each:

New enquiry → Review and quotation → More information (if needed) → Customer approval → Advance payment → Production → Quality check → Balance payment → Dispatch → On its way → Delivered

The names of the steps are in `src/lib/admin/workflow.ts`. The website keeps to the order: an outfit is ready only after all four points of the quality check, and leaves only once the balance is recorded.

Good to know:

- A question to a customer appears in their account, where they answer it. An answer by phone or WhatsApp can be written down for them, and is marked so.
- A quotation can be saved as a draft. The customer sees nothing until it is sent.
- If someone pays on delivery, a person with Money access lets the outfit leave with a reason. The amount stays due under Payments.
- Only a customer can approve a quotation. Staff cannot do it for them.
- Work starts once the advance has been recorded, unless someone with Money access allows it earlier.
- Payments you record are notes of money you have really received. Online payments, and refunds made in Razorpay, appear by themselves and cannot be crossed out. A wrong entry of your own is crossed out with a reason, never deleted.
- Every payment has a numbered receipt, for the customer in their account and for staff with Money access on the order. It can be printed or saved as a PDF. It is a receipt, not a tax invoice: if you are registered for GST, ask your accountant what else you must give.
- A refund lowers what an order has paid only once Razorpay has processed it. Until then the customer reads that it is on its way, and if it fails you get an alert. If a refund does not show up, press "Look up refunds" beside the payment.
- While automatic messages are off, nothing is sent by itself. The WhatsApp links always work: they open a chat with the words ready, and you press send.
- Under Messages you see what was sent, what failed and why, and can send it again.
- Gallery and product pictures are public in Cloudinary under `afsaira/gallery` and `afsaira/products`.

## Delete a customer's information

Customers may ask for this, and the Privacy Policy promises it. The owner opens the request, or the person under Customers, and finds it under "If they ask you to delete their information". An order in progress has to be delivered or cancelled first. A finished order keeps what your accounts need. Make sure that the request really comes from that person. Copies in WhatsApp, emails and at other services have to be deleted there. [docs/DATA-MODEL.md](docs/DATA-MODEL.md#deleting-somebodys-information) lists exactly what goes and what stays.

## Go live

[docs/DEPLOYMENT-CHECKLIST.md](docs/DEPLOYMENT-CHECKLIST.md) is the complete list to tick off, with every key, account and business detail. The steps are explained here.

Do these in order. Steps 1 to 6 put the website online with accounts and the admin area. The rest can wait, and the website works without it. Once the owner has access, `/admin/setup` shows what is connected, what is missing, the webhook addresses and the WhatsApp wording to submit.

Never commit a key or send one in a chat.

### 1. Put the website online

The project is prepared for [Vercel](https://vercel.com): `vercel.json` runs it in Mumbai and calls the scheduled job every 10 minutes. Both need the Pro plan, which has a free trial. Vercel's free plan is only for non-commercial use, and refuses to deploy a job that runs this often.

1. Sign up with the GitHub account that owns this repository and start the Pro trial.
2. Add New > Project, import `Afsaira_Boutique`, and press Deploy. Change nothing else.

The website is now online, with the form, accounts and payments still closed and search engines kept out. Each later push to `main` updates it. On another host: use Node.js 22 or newer and https, set `NEXT_PUBLIC_SITE_URL` before building, and have the host call `/api/cron` with the header `Authorization: Bearer YOUR_CRON_SECRET`.

### 2. Create the database

1. Create a project at [Firebase](https://console.firebase.google.com). Google Analytics is not needed.
2. Open Firestore > Create database. Choose Mumbai (`asia-south1`), which cannot be changed later, and **production mode**.
3. The free **Spark** plan is enough for testing: no payment card is needed. It allows about 50,000 reads and 20,000 writes a day, and the database stops answering for the rest of the day if they run out. Move to the Blaze plan before real customers depend on the website. It also adds backups.
4. Publish the rules and indexes from the project folder:

   ```bash
   npx firebase-tools@15 login
   ```
   ```bash
   npx firebase-tools@15 deploy --only firestore --project YOUR_PROJECT_ID
   ```

### 3. Switch on sign-in

1. Open Authentication > Get started > Sign-in method, and switch on **Email/Password** only.
2. Under Settings, keep email enumeration protection on, set a password policy of at least 8 characters, and add your website's address to the authorised domains.
3. Under Templates, put AFSAIRA's name in the confirmation and password emails.

### 4. Collect the keys

1. In Firebase, open Project settings > Service accounts > Generate new private key. Keep the file outside the project folder.
2. Give the helper its path:

   ```bash
   npm run live-settings -- "path/to/the-key-file.json"
   ```

3. It writes `.env.live`, which Git ignores. Open that file and fill in `FIREBASE_WEB_API_KEY` (Project settings > General) and `CLOUDINARY_URL` ([Cloudinary](https://cloudinary.com) > API Keys).
4. Check everything. It lists what is left to do, and never prints a secret:

   ```bash
   npm run live-settings
   ```

5. Open bookings, accounts and the shop. Before real customers come, the Privacy Policy has to be in force:

   ```bash
   npm run open-website
   ```

### 5. Give the keys to the website

In Vercel, open the project > Environment Variables > Import .env, and choose `.env.live`. Select **Production** only, so that previews of unfinished work never touch real customers. Save, then redeploy.

Accounts are now open. Keep the address to yourselves until the Privacy Policy is finished, because an account holds personal details.

### 6. Give the owner access

1. The owner creates an account on the live website and opens the link in the confirmation email.
2. On the computer that has `.env.live`, run this once:

   ```bash
   npm run make-owner -- owner@example.com
   ```

3. The owner signs in and opens `/admin`.

Add the settings of the steps below in the same place in Vercel, then redeploy.

### 7. Email

1. Create an account at Resend and verify your domain there.
2. Fill in `RESEND_API_KEY`, `EMAIL_FROM` and `STAFF_ALERT_EMAILS`, and set `MESSAGES_OPEN=true`.
3. Send yourself a test booking, then look under Messages in the admin area.

### 8. Online payment

1. Create a Razorpay account and finish its business checks (KYC).
2. Add a webhook to `https://YOUR-WEBSITE/api/hooks/payments` with a secret you make up, for the events `payment.authorized`, `payment.captured`, `payment.failed`, `order.paid`, `refund.created`, `refund.processed` and `refund.failed`. `/admin/setup` shows them too, and when the webhook last brought news.
3. First use test keys with `PAYMENTS_OPEN=test`, on a copy of the website with its own Firebase project: a test payment marks an order as paid. Buy a piece, pay an advance, close the window during a payment, and make a refund.
4. Then use live keys, with a webhook made in live mode, and `PAYMENTS_OPEN=true`. Pay one small real order yourself and refund it.

With test keys, receipts and emails say that they are only a test, and no WhatsApp message goes out about a payment, because its approved wording could not say so.

Refunds are made in the Razorpay dashboard. To stop online payments, set `PAYMENTS_OPEN=false` but leave the keys in place, so that money already on its way is still recorded.

How a payment is kept safe:

- The website's server makes the Razorpay order, with the amount taken from the approved quotation or the shop order. A different amount from the browser is refused.
- A "success" in the customer's browser counts for nothing by itself. The server checks its signature, then asks Razorpay whether the money has arrived.
- A webhook counts only with Razorpay's signature. One that comes twice is recognised, and each payment and refund is recorded once under Razorpay's own number.
- Card, bank and UPI details are typed into Razorpay's window and never reach this website. We keep only the amount, the day, Razorpay's number and whether it was, for example, UPI or a card.

### 9. Couriers

1. In Shiprocket, save your pickup address, fill the wallet, and create an API user with access to orders, shipments and courier.
2. Fill in the `SHIPROCKET_` settings and set `COURIER_OPEN=true`.
3. Under Settings > API > Webhooks, add `https://YOUR-WEBSITE/api/hooks/parcels` with `SHIPROCKET_WEBHOOK_KEY` as the token.
4. Shiprocket has no test mode. Try it with one real parcel, and cancel it if you do not want to send it.

### 10. WhatsApp

1. Set up the WhatsApp Business Platform in Meta Business Suite. The number you connect there may stop working in the normal WhatsApp app, so consider a separate one.
2. Create the templates listed under `/admin/setup`, word for word, and wait until Meta approves them.
3. Fill in the `WHATSAPP_` settings. Use a permanent system user token, because the one Meta shows first ends after a day.
4. Add a webhook to `https://YOUR-WEBSITE/api/hooks/whatsapp` with your `WHATSAPP_VERIFY_TOKEN`, for the field `messages`.

Only customers who ticked the box, or switched it on in their account, get WhatsApp messages. Replying STOP ends them. Other replies reach you as an email alert.

### 11. n8n (optional)

Add a Webhook node that accepts POST and checks the header `X-Afsaira-Key`. Put its address and that key in `N8N_WEBHOOK_URL` and `N8N_WEBHOOK_SECRET`. It gets the event, reference, garment, a link to the admin area and whether it was only a test payment, and no personal details.

### 12. Last checks

- `/admin/setup` has nothing left under "Before launch", and a lawyer has read the policies.
- Your own photographs have replaced the samples.
- Someone has bought a piece, and someone has gone from booking to delivery, once on the real website.
- Then set `SITE_INDEXABLE=true`.

### Tests

```bash
npm run build
npm run test:backend
```

This checks the design system, page titles, the sitemap, security headers, the database rules, products and stock, checkout, bookings and their times, settings, accounts, quotations, tracking, appointments, the admin area, deleting personal information, payments, messages and couriers against local Firebase emulators, with stand-ins for every other service. It needs Java 21 or newer and touches no real account.

## Policies are drafts

The four policies have not been reviewed by a lawyer. Text in `[[double brackets]]` is a decision AFSAIRA still has to make and shows on the site as "To confirm". To publish one, resolve every bracket, have it reviewed, then set `effectiveFrom`. This removes the draft notice and lets search engines list the page.

## Status

Built: foundation and homepage (Phase 1); About, collections, gallery, contact and draft policies (Phase 2); 3D design, custom stitching form and enquiry storage (Phase 3); customer accounts, quotation approval, order tracking and appointment requests (Phase 4); admin area (Phase 5); online payment, automatic messages, courier booking and launch preparation (Phase 6). Since then: the design system, the new homepage with the campaign photograph, the redesigned customer pages, and the ten-step booking form with a measurement list for each garment and picture uploads that show their progress. Then the backend was completed: measurement records with their history, permission for each upload, protection against repeated enquiries, and the documented data model. Then the admin area was completed: the whole workflow from enquiry to delivery with questions, quotation drafts, a quality check, the balance before dispatch, and a history on every record. Then payments and messages were completed: a receipt for every payment, the state of each refund, protection against repeated webhooks, and a separate message for each step from enquiry to delivery. Then the whole website was reviewed: [docs/PRODUCTION-READINESS.md](docs/PRODUCTION-READINESS.md) has the results.

The latest step turned the website into a shop: ready-made pieces with sizes, colours and stock, bag, checkout, online payment and cash on delivery; a short booking form with real times in place of the ten-step form and its measurements; a new look with a campaign film, silk in 3D and a rotating gallery; and an admin area that manages all of it. [docs/AUDIT.md](docs/AUDIT.md) is the audit it began with.

**Not ready for customers yet.** The policies are drafts, AFSAIRA's contact details are missing, and nothing has been confirmed with real accounts except that a Firebase test project answers its set-up check. Payments, messages, pictures and couriers have been tested only against stand-ins. Work through the [deployment checklist](docs/DEPLOYMENT-CHECKLIST.md) first.
