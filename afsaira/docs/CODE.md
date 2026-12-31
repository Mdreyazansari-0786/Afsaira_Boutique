# The code

## Change things in the code

| To change | Edit |
|---|---|
| Names of the brand, designer and owner | `backend/src/shared/site.ts` |
| Homepage pictures and the words below the opening | `frontend/src/content/home.ts` |
| Menu and footer links | `frontend/src/config/navigation.ts` |
| Shop categories and garments | `backend/src/shared/content/categories.ts`, `backend/src/shared/content/garments.ts` |
| Sample pictures | `frontend/src/content/sample-products.ts`, `frontend/src/content/gallery.ts` |
| About and Contact: wording, pictures, your story and portraits | `frontend/src/content/pages.ts` |
| Booking form: wording and pictures | `frontend/src/content/booking.ts`, `frontend/src/content/garment-photos.ts` |
| Booking form: choices and limits | `backend/src/shared/booking`, `backend/src/shared/enquiry/options.ts` |
| Policies | `frontend/src/content/policies.ts` |
| Accounts and tracking: wording and pictures | `frontend/src/content/account.ts` |
| Wording of automatic emails and WhatsApp messages | `backend/src/shared/content/messages.ts` |
| Staff areas and the admin menu | `backend/src/shared/admin/areas.ts` |
| Names of enquiry, order and appointment stages, delivery and payment methods | `backend/src/shared/orders/stages.ts` |
| Colours, text sizes, spacing and speeds | `frontend/src/styles/tokens.css` |

Missing contact details show as "To be added" until they are filled in. So do your story (`story`) and the two portraits (`portraits`) on the About page: write only what is true, and take the "Portrait to be added" label out of `frontend/src/app/about/page.tsx` when the portraits are in.

After changing anything in `backend/src/shared`, run `npm run share` in `backend`: the website has its own copy.

## How it fits together

- `frontend/src/app`: pages.
- `frontend/src/components/home`: one file per homepage section.
- `frontend/src/components/three-d`: the turning gold logo (`emblem`), the floating photographs (`photo-stack`) and an order's progress (`stage-flow`) use CSS 3D, so they work without WebGL. `silk` is flowing cloth and `sequins` are the sequins drifting over the opening film, both in WebGL (React Three Fiber). They are fetched only when they are near the screen and the page has settled, stopped when it is out of sight and thrown away afterwards. Phones, slow devices, devices without a graphics card, and visitors who asked for less movement or data see a still picture of the silk and no sequins.
- `frontend/src/lib/turning.ts`: pictures that go on by themselves, used by the gallery slideshow and the pieces in the opening. They never wait for the mouse or a click. In the gallery, a button that keyboard users find stops them.
- `frontend/src/components/shop/product-tile.tsx` with `.product-grid`: the one product card. Use both for every list of products, so that cards have the same size on all pages.
- `data-tilt` on an element makes it lean towards the pointer (`frontend/src/components/motion/tilt-effects.tsx`).
- `frontend/src/components/shop`, `backend/src/shared/shop`: shop, bag, wishlist and checkout. The bag and the wishlist stay in the visitor's browser and hold no prices. `backend/src/services/shop.ts` prices every order itself and takes the pieces from the stock in one step, so the last one is sold once.
- `frontend/src/components/booking`, `backend/src/shared/booking`, `backend/src/services/bookings.ts`: the three-step booking form, the free times, and every change to an appointment. No body measurement is asked for or accepted.
- `backend/src/shared/settings.ts`, `backend/src/services/site-settings.ts`: what the owner sets in the admin area.
- `backend/src/routes/stitching.routes.ts`: reference pictures. They arrive one by one at `backend/src/routes/stitching.routes.ts` and are kept by `backend/src/services/uploads.ts`: privately, and for a day only unless an enquiry uses them.
- `backend/src/services/upload-permit.ts`: lets one browser upload after the customer agrees. `measurements.ts`: finds and deletes measurement records from the earlier form when somebody's information is deleted.
- `frontend/src/components/account`, `frontend/src/app/account`: sign-in and the customer's pages. `backend/src/services/session.ts` decides who is signed in, and `backend/src/services/orders.ts` holds everything a customer may see or change.
- `frontend/src/app/admin`, `frontend/src/components/admin`: the staff area. `backend/src/services/admin/staff.ts` decides who may open what, on every request. Every change goes through `backend/src/services/admin/actions.ts`, which lists each action with the access it needs, and is checked by `backend/src/shared/admin/shapes.ts`.
- `backend/src/services/settings.ts`: which outside services are switched on. Each stays off until its own switch and every key it needs are set.
- `backend/src/services/payments.ts`, `refunds.ts`: online payments. The amount comes from the order, and only Razorpay's own word counts as money received or given back. `razorpay.ts` holds the calls to Razorpay, `webhook-log.ts` remembers which of its news was dealt with, and `receipts.ts` reads payments back for lists and receipts.
- `backend/src/services/messages`: a message is written to the database together with the change it is about, then sent, and tried again if that fails.
- `backend/src/services/parcels.ts`, `shiprocket.ts`: comparing and booking couriers. Each step is saved, so a repeat never books twice.
- `backend/src/routes/hooks.routes.ts`: where Razorpay, WhatsApp and Shiprocket report news. `backend/src/routes/hooks.routes.ts`: the scheduled job.
- `frontend/src/proxy.ts`: tells browsers which other websites our pages may use.
- `backend/src/services/showcase.ts`: products and the gallery. Public pages are rebuilt after each change.
- `firestore.rules`: no browser may read or write the database, staff included. Everything goes through the server. [DATA-MODEL.md](DATA-MODEL.md) lists every collection, its fields, and who may reach it.
- `frontend/src/components/motion/film.tsx`: the films. A still picture shows first; the opening film starts at once, the others after the page has loaded. A film plays while it is on the screen, and stays a picture for visitors who prefer less movement or save data. They get a button to play the opening film. Phones get a smaller, upright film. For everybody else there is no button to stop it, as AFSAIRA asked.
- **AFSAIRA's own campaign film**: upload it under Admin > Homepage. Or replace `frontend/public/videos/afsaira-fashion-campaign.mp4` (1920 × 1080), `afsaira-fashion-campaign-mobile.mp4` (720 × 1280) and their stills in `frontend/public/images`. Silent MP4 (H.264), 10 to 20 seconds, under about 7 MB and 3.5 MB. The films there now are stock.
- `frontend/src/styles/home.css`: the layout of the homepage, section by section.
- `frontend/src/components/motion/scroll-effects.tsx`: every scroll effect, switched on with `data-*` attributes.

All pictures in `frontend/src/assets/photos` and `frontend/src/assets/products` are free stock photographs, listed in `frontend/src/assets/photos/CREDITS.md`. They are not AFSAIRA's work and are labelled as samples on the site. Replace them with AFSAIRA's own photographs before launch; the stock licences do not include permission from the people pictured.

## Design system

Every page is built from the same parts. To see them all, run `npm run dev` and open <http://localhost:3000/design-system>. That page does not exist on the live website.

- **Colours**: `frontend/src/styles/tokens.css` holds the brand colours and what each is used for in the Rose theme (the default), the Plum theme and the coloured bands. The rhythm: rose petal `#FADDE3` for shopping, lilac `#E8D8F0` for the fitting room, berry wine `#6B1238` for the brand's story and dark plum `#2C0D1D` for campaign and gallery. Champagne `#ECC9A5` and rose gold `#BF9560` are accents, never small text on a light background. `backend/src/shared/palette.ts` repeats the brand colours for emails and the payment window.
- **Type**: Cormorant Garamond for headings (`display-1`, `display-2`, `display-3`), Manrope for everything else (`lead`, `caption`).
- **Space**: `py-section`, `py-band`, `pt-page`, `mt-head` and `gap-x-column` grow smoothly from phone to wide screen. `wrap` sets the edges of the page.
- **Parts**, in `frontend/src/components/ui`: `Button`, `ButtonLink`, `TextLink`, `TextButton`, `IconButton`, `Badge`, `Notice`, `Section`, `SectionHeading`, `PageHeading`, `PhotoFrame`, `PhotoCard`, `FramedCard`, `EmptyState`, `Waiting`, `Field`, `SelectField`, `Checkbox` and `ChoiceCard`. Their look is in `frontend/src/styles/components.css`.
- **Openings**: `SplitPage` in `frontend/src/components/layout` sets a page's first words beside a tall photograph, `Breadcrumbs` shows where the page sits, and `NextPage` leads on to the next one.
- **Theme**: `frontend/src/lib/theme.ts` changes and remembers it. `frontend/src/lib/head-script.ts` applies it before the page appears.
- **Logo**: made from the supplied artwork in `frontend/src/assets/logo.webp`, unchanged.

`frontend/tests/design-system.test.mjs` fails if text becomes hard to read in any theme, if the two colour files disagree, or if a page brings its own colours or rounded corners.
