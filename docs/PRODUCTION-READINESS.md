# Production-readiness review

Reviewed on 27 December 2026.

## Verdict: not ready for real customers

The website's own code passed its checks. What is missing lies mostly outside the code: legal texts, business details, real accounts and a test with the real services. Until every point below is closed, use it only for testing with invented names.

| Critical and still open | Who can close it |
|---|---|
| The four policies are drafts with more than 30 gaps, and no lawyer has read them. Customers would agree to an unfinished Privacy Policy | AFSAIRA and a lawyer |
| No phone, email, address or grievance officer on the website | AFSAIRA |
| Secret keys used for testing have been shown outside the computer they belong on. They must be replaced before any real customer's information is kept | AFSAIRA |
| No registration, enquiry, picture, email or payment has been confirmed with a real service. Firebase answered its set-up check, the rest was tested against stand-ins | AFSAIRA, with the checklist |
| Not deployed, no domain, no paid hosting, and no backups | AFSAIRA |
| All photographs and the homepage films are stock, marked as samples | AFSAIRA |

[DEPLOYMENT-CHECKLIST.md](DEPLOYMENT-CHECKLIST.md) lists every step.

## Found and fixed in this review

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

**Design.** 13 public pages at phone, tablet and desktop width, in both themes: nothing overflows, no broken picture, no text under 12 pixels. Navigation, the phone menu, keyboard use and the theme switcher work. With reduced motion switched on, movement stops.

**Function.** Every page, the ten-step form with each garment's measurements, pictures, appointments, sign-in, enquiries that survive reloads and repeats, quotations, approval, tracking, all staff areas, receipts, refunds and messages.

**Security.**

| Topic | Result |
|---|---|
| Firestore rules | Browsers can read and write nothing, staff included |
| API routes | Each one checks where the request comes from and who sends it. Every staff action names the access it needs |
| Input | Unknown fields and values outside their limits are refused on the server |
| Uploads | At most 800 KB each, real pictures only, kept privately, opened by links that last two minutes |
| Secrets | None in the code, its history or the files sent to browsers |
| Sign-in | A cookie scripts cannot read, checked with Firebase each time. Staff sign in again after 12 hours |
| Payments | Only a signature checked on the server, and Razorpay's own answer, count as paid. Tested against a stand-in |
| Spam | Limits by connection, mobile number and hour, a hidden field, and recognition of repeats |
| Known weaknesses in the packages used | None (`npm audit`) |

**Search.** Every public page has its own title, description, address, one main heading and a picture for sharing. Private pages, drafts and samples stay out of search. Search engines are kept out until `SITE_INDEXABLE=true`.

**Speed.** Lighthouse on this review's computer, imitating a mid-range phone:

| Page | Performance | Accessibility | Best practices | Search* | Main content visible | Layout shift |
|---|---|---|---|---|---|---|
| Home, before | 54 | 96 | 100 | 100 | 3.4 s | 0 |
| Home, now | 95 to 100 | 100 | 100 | 100 | 0.9 to 2.8 s | 0 |
| Women's collection | 87 to 89 | 100 | 100 | | 3.8 to 4.0 s | 0 |
| Custom stitching | 93 to 94 | 100 | 100 | 100 | 3.0 to 3.2 s | 0 |
| About | 90 | 100 | 100 | | 3.4 s | 0 |
| Gallery | 100 | 100 | 100 | | 1.5 s | 0 |
| Contact | 95 | 100 | 100 | | 2.9 s | 0 |

\* With `SITE_INDEXABLE=true`, as after launch.

On a desktop, Home and the women's collection score 100. Google calls 2.5 seconds good for the main content, so several pages are above it in this calculation. With the connection and processor really slowed down, the first view stood after 1.1 to 1.8 seconds. This computer has no graphics card, so the moving cloth was not part of these figures. Measure again on the real address, on a real phone.

**Runs.**

| Check | Result |
|---|---|
| ESLint, TypeScript, production build | No errors |
| `npm run test:backend` | 120 of 120 |
| Browser checks of the customer pages, the form, accounts, the admin area and payments | All pass, except one email picture on an outside host that the test network blocks |

## Known limits

Not critical, but good to know:

- Staff sign in with a password only. There is no second step yet, so passwords must be long and not used elsewhere.
- Old enquiries are not deleted by themselves, because AFSAIRA has not decided how long to keep them.
- Customers ask AFSAIRA to delete or send their information. There is no button for it in their account, except for measurements.
- Pages allow the small scripts Next.js puts into them. A stricter rule would mean building every page anew for each visitor.
- Nothing tells you when the website is down. See "Later" in the checklist.
- Resend, Razorpay, Shiprocket, WhatsApp and n8n keep their own copies, which are deleted there.
