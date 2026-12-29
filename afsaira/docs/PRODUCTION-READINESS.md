# Production-readiness review

Reviewed on 29 December 2026, after the project was split into a website and a backend.

## Verdict: not ready for real customers

The website's own code passed its checks. What is missing lies mostly outside the code: legal texts, business details, real accounts and a test with the real services. Until every point below is closed, use it only for testing with invented names.

| Critical and still open | Who can close it |
|---|---|
| The four policies are drafts with more than 30 gaps, and no lawyer has read them. Customers would agree to an unfinished Privacy Policy | AFSAIRA and a lawyer |
| No phone, email, address or grievance officer on the website | AFSAIRA |
| No product of AFSAIRA's own: the shop shows samples without prices, which cannot be bought. Add the first one under Admin > Products | AFSAIRA |
| Secret keys used for testing have been shown outside the computer they belong on. They must be replaced before any real customer's information is kept | AFSAIRA |
| No registration, booking, order, picture, email or payment has been confirmed with a real service. Firebase answered its set-up check, the rest was tested against stand-ins | AFSAIRA, with the checklist |
| Neither program is deployed, no domain, no paid hosting, and no backups | AFSAIRA |
| All photographs and the homepage films are stock, marked as samples | AFSAIRA |

[DEPLOYMENT-CHECKLIST.md](DEPLOYMENT-CHECKLIST.md) lists every step.

## The customer journeys

Clicked through by a program in a real browser on 29 December 2026, with both built programs, local Firebase emulators and stand-ins for the paid services. **Not with AFSAIRA's real Firebase project**, which cannot be reached from the computer these tests run on. `npm run setup` and one try by hand close that gap.

| | Journey | Result |
|---|---|---|
| 1 | Registration | PASS |
| 2 | Login | PASS |
| 3 | Logout | PASS |
| 4 | Product listing | PASS |
| 5 | Product detail | PASS |
| 6 | Add to cart | PASS |
| 7 | Cart after a refresh | PASS |
| 8 | Checkout with cash on delivery. A double click makes one order | PASS |
| 9 | Order saved in the database | PASS |
| 10 | Customer order history | PASS |
| 11 | Custom stitching submission | PASS |
| 12 | Store visit booking | PASS |
| 13 | Home appointment booking, with a picture | PASS |
| 14 | Customer booking history | PASS |
| 15 | Admin login | PASS |
| 16 | Admin dashboard, all sections | PASS |
| 17 | Product and category creation and editing | PASS |
| 18 | Admin order management | PASS |
| 19 | Admin booking management | PASS |
| 20 | Notifications for customer and admin | PASS in the admin area. Emails and WhatsApp: PASS against stand-ins, BLOCKED for real until their keys are in `backend/.env` |

BLOCKED until AFSAIRA adds keys: online payment (Razorpay), email (Resend), WhatsApp (Meta), couriers (Shiprocket). Each one's settings are in the [README](../README.md#settings), and how to get them is in [GO-LIVE.md](GO-LIVE.md).

## Found and fixed in the review of 27 December

| Area | Problem | Now |
|---|---|---|
| Privacy | The policy promises deletion on request, but nobody could do it in the admin area | The owner can delete an enquiry with everything belonging to it, or close an account. Orders in progress are protected, and finished ones keep only what accounts need |
| Security | A visitor with an IPv6 connection could get around the limits on enquiries and tracking by changing address | The whole home network counts as one visitor |
| Security | A very large request was read in full before being refused | Reading stops at the limit |
| Security | Other websites' windows were not kept apart from ours | A header separates them |
| 3D | On a device without a graphics card the moving cloth froze the page for many seconds | Such a device got the still photograph. The moving cloth has since been taken off the homepage |
| Speed | The main picture of several pages loaded late. The About page sent phones a picture 3840 pixels wide | Loaded first, and in a fitting size |
| Speed | The phone menu brought an animation library to every page, and hidden logo pictures loaded everywhere | The menu needs no library. The logo opening loads only when it plays |
| Accessibility | Some homepage words were too faint while they faded in | Readable from the start |
| Theme | A second open tab kept the old theme | It follows |
| Search | No structured data. The sitemap could not take in finished policies | Both added, using only facts that have been filled in |
| Errors | If the frame of the website itself failed, a plain browser message appeared | A page in AFSAIRA's look, with a way to try again |

## Checked

**Design.** Every public page a visitor can reach by links, at phone, tablet, laptop and wide width: no broken link or picture, nothing overflows, one main heading each, no error in the browser. Both themes were looked at by eye on phone and desktop, and the main pages on tablet and wide screens. The colours of both themes pass the contrast check for small text. With reduced motion switched on, movement stops.

**Function.** In a browser, on a phone and a desktop: product, bag, checkout, cash order, order page, the booking form from start to finish, the customer's appointments, and the main pages of the admin area. In the automated tests: prices and stock decided by the server, the last piece sold once, unpaid pieces going back on sale, online payment and its webhooks, full appointment times refused, confirming, proposing, moving and cancelling appointments, every staff action with and without the access it needs, settings, quotations, tracking, receipts, refunds and messages.

**Measurements.** No page asks for one and the server refuses any that is sent. Records from the earlier form are untouched.

**Security.**

| Topic | Result |
|---|---|
| Firestore rules | Browsers can read and write nothing, staff included |
| API | Only the website's own address may use it. Each route checks where the request comes from and who sends it. Every staff action names the access it needs |
| Input | Unknown fields and values outside their limits are refused on the server |
| Uploads | At most 800 KB each, real pictures only, kept privately, opened by links that last two minutes |
| Secrets | None in the code, its history or the files sent to browsers |
| Sign-in | A cookie scripts cannot read, checked with Firebase each time. Staff sign in again after 12 hours. Registering never makes an administrator |
| Payments | Only a signature checked on the server, and Razorpay's own answer, count as paid. Tested against a stand-in |
| Spam | Limits by connection, mobile number and hour, a hidden field, and recognition of repeats |
| Known weaknesses in the packages used | None (`npm audit`) |

**Search.** Every public page has its own title, description, address, one main heading and a picture for sharing. Private pages, drafts and samples stay out of search. Search engines are kept out until `SITE_INDEXABLE=true`.

**Speed.** Measured on 28 December, before the split; the pages themselves did not change. Lighthouse on the review's computer, imitating a mid-range phone:

| Page | Performance | Accessibility | Best practices | Main content visible | Layout shift |
|---|---|---|---|---|---|
| Home | 85 | 100 | 100 | 3.5 s | 0 |
| Shop | 82 to 87 | 100 | 100 | 3.4 to 4.2 s | 0 |
| Product | 82 to 87 | 100 | 100 | 3.6 to 4.1 s | 0 |
| Custom stitching | 92 to 93 | 100 | 100 | 2.8 to 3.1 s | 0 |
| Gallery | 76 to 80 | 100 | 100 | 4.7 to 5.3 s | 0 |
| About | 84 | 100 | 100 | 3.6 s | 0 |

These seconds are calculated. With the connection and processor really slowed down, the main content stood after 3.3 seconds on Home, 2.5 on Shop (before a last improvement) and About, and 2.3 on a product, with scores from 69 to 87 (measured before the homepage and gallery got their new moving parts). Google calls 2.5 seconds good. On a desktop, Home scores 95. This computer has no graphics card, so the 3D silk and sequins were not part of these figures and have not been seen on a real one. The search score is lower only because search engines are kept out for now. Measure again on the real address, on a real phone.

**Runs.**

| Check | Result |
|---|---|
| ESLint, TypeScript, production build | No errors |
| Tests of the backend, with both programs running | 132 of 132 |
| Tests of the design system, in the website | 3 of 3 |
| Links, errors and width of every public page | No problem found |

## Known limits

Not critical, but good to know:

- Staff sign in with a password only. There is no second step yet, so passwords must be long and not used elsewhere.
- The bag and the wishlist stay on one device. They do not follow a customer to another one.
- Pieces cannot be sent back or exchanged through the website. Customers write to AFSAIRA, and refunds are made in Razorpay.
- An order that is on its way can no longer be cancelled. If a piece comes back, staff count it into the stock by hand.
- Old enquiries are not deleted by themselves, because AFSAIRA has not decided how long to keep them.
- Customers ask AFSAIRA to delete or send their information. There is no button for it in their account.
- Pages allow the small scripts Next.js puts into them. A stricter rule would mean building every page anew for each visitor.
- Nothing tells you when the website is down. See "Later" in the checklist.
- Resend, Razorpay, Shiprocket, WhatsApp and n8n keep their own copies, which are deleted there.
