# Data model

Everything AFSAIRA stores is in Cloud Firestore, except passwords (Firebase Authentication keeps those, and we never see them) and picture files (Cloudinary).

**State of the connection.** The website has been tested only against Firebase's local emulators and a stand-in for Cloudinary. A real Firebase project has been set up for testing: its key, database, rules, indexes and sign-in answered the set-up check. No registration, enquiry or picture has been confirmed there yet. Until everything is connected, the form and the accounts stay closed and say so. The README explains how to connect one under "Go live", and `npm run live-settings` checks it for real.

## Who can reach it

No browser reads or writes Firestore. `firestore.rules` refuses everyone, including signed-in customers and staff. Every request goes to the website's server, which decides on each request:

| Who | How the server knows | What they reach |
|---|---|---|
| Visitor | Nothing needed | Can send a booking or a question, and follow one with its reference and the mobile number on it |
| Customer | Session cookie, checked with Firebase every time | Records whose `customerUid` is their own, field by field. Staff notes are never included |
| Staff | The same cookie, plus a record in `staff` and a sign-in within 12 hours | Only their areas: `enquiries`, `orders`, `money`, `website` |
| Owner | `staff` record with `role: "owner"` | Everything, including staff access |

Why not let customers read their own records directly with rules? Rules allow or refuse a whole record. An enquiry also holds staff notes, so a direct read would show them. One closed door is also easier to check than many half-open ones.

The code: `backend/src/services/session.ts` (customers), `backend/src/services/admin/staff.ts` (staff), `backend/src/services/admin/actions.ts` (which access each change needs).

## How the records belong together

```text
customers/{uid} ──┬── enquiries/{id} ──┬── quotations/q1, q2, …
staff/{uid}       │                    ├── orders/{same id}         after approval
                  │                    ├── appointments/{same id}   the visit they asked for
                  │                    ├── measurements/{…}         old records only
                  │                    └── uploads/{…}              reference pictures
                  └── orders/{id}              bought in the shop
orders/{id} ──────┬── payments/{…}
                  └── checkouts/{…}
products/{id}     pieces and their stock
slots/{type_day_time}   who holds an appointment time
settings/{name}   what the owner sets
```

An enquiry, its order and its appointment share one id, so they can be read together without a search. `customerUid` is `null` for a guest. When the guest adds the enquiry to an account, it is filled in on the enquiry, order, appointment and measurements together.

Amounts are whole rupees. Mobile numbers are stored as `+91…`. Days are text such as `2027-01-31`, meant as days in India. Everything marked *time* is a Firestore timestamp.

## Customers and access

### `customers/{uid}`

Made at the first sign-in. The id is the Firebase Authentication user. The email lives in Authentication only.

| Field | Type | Meaning |
|---|---|---|
| `name` | text | |
| `phone` | text or null | Fills in new enquiries. It never gives access to anything |
| `address` | map or null | `name, phone, line1, line2, city, state, pincode`, saved when a quotation is approved |
| `consent` | map | `privacy`: whether they agreed. `policy`: which version |
| `createdAt`, `updatedAt` | time | |

### `staff/{uid}`

Written by the owner in the admin area, and for the first owner by `npm run create-admin`. Removing the record ends the access at once.

`name`, `email`, `role` (`owner` or `staff`), `areas` (list of `enquiries`, `orders`, `money`, `website`), `addedBy`, `updatedAt`.

### `activity/{auto}`

The history. Written in the same step as each change by staff, a customer's answer, an online payment or news from the courier. Added to, never edited: `at` (time), `uid` (null when it was not staff), `name` (`Customer`, `Razorpay` or `Shiprocket` when it was not staff), `text`, `about` (the id an enquiry and its order share, or null).

## Shop

### `products/{id}`

Changed by staff with `website` access. Only published ones are shown.

| Field | Type | Meaning |
|---|---|---|
| `published`, `featured`, `isNew` | true or false | |
| `permission`, `trial` | true or false | AFSAIRA made the piece and may show its pictures, or it is a sample put on sale to try the shop. Exactly one is true |
| `position` | number | Place in the shop |
| `slug` | text | The address, `/product/…`. Fixed when the product is made |
| `name`, `text`, `description`, `fabric`, `care` | text or null | |
| `categories` | list | Ids from `backend/src/shared/content/categories.ts` |
| `garment` | text | Id from `backend/src/shared/content/garments.ts` |
| `pictures` | list | `id, publicId, url, width, height, view, colour, alt`. The first stands in lists |
| `price`, `salePrice` | number or null | Whole rupees. Without a price it cannot be bought |
| `sizes`, `colours` | list | A colour is `id, name, swatch` |
| `stock` | map | Pieces left by size and colour, such as `M|deep-red: 2`. A new pair begins at 0 |

Stock changes in three ways only: staff count it (refused if it moved in the meantime), an order takes pieces, and a cancelled or unpaid order puts them back. Each happens once, in one transaction with the order. Pieces from the earlier, simpler catalogue are still read; saving them in the admin area brings them to this shape.

The bag and the wishlist are kept in the visitor's own browser, not here.

## Enquiries

### `enquiries/{id}`

The id is a UUID made in the browser, so that a repeat after a lost connection is recognised. Written by the form, then changed only by staff and by the customer's answers to a question or a quotation.

| Field | Type | Meaning |
|---|---|---|
| `reference` | text | `AF-` and seven characters, for people |
| `status` | text | `new`, `in-review`, `needs-info`, `quoted`, `changes-requested`, `approved`, `declined`, `closed` |
| `source` | text | `website` |
| `customerUid` | text or null | |
| `customer` | map | `name, phone, email` as given for this enquiry |
| `garment` | map | `type`, `other` (own words), `wearer` (`woman` or `girl`) |
| `visit` | map | The appointment asked for: `type` (`store` or `home`), `date`, `time` |
| `design` | map | `notes`, and `idea` for a design chosen in the gallery or the shop |
| `fabric`, `occasion`, `design.fit` | | Only on requests from the earlier, longer form |
| `measurement`, `measured` | map | Only on requests from the earlier form. See [Old measurement records](#old-measurement-records) |
| `pictures` | list | Design references, see below |
| `delivery` | map | `region, line1, line2, city, pincode` of a home appointment. Null for a store visit |
| `instructions` | text or null | |
| `consent` | map | `privacy, guardian, pictures, whatsapp, policy` |
| `questions` | list | What staff asked: `id, text, askedAt, askedBy, answer, answeredAt, answeredBy` (`customer`, or the member of staff who wrote the answer down). Only the last one can be open |
| `quotationId` | text | The current quotation |
| `quotationDraft` | map | An unfinished quotation, exactly as typed: `items, advance, expectedBy, validUntil, message, by, at`. Never shown to the customer, and gone once a quotation is sent |
| `staffNote` | text | Never shown to the customer |
| `erasedAt` | time | When the personal details were deleted on request. Missing otherwise |
| `createdAt`, `updatedAt` | time | |

An enquiry never becomes an order by itself.

**Design references.** Each entry of `pictures` holds `publicId, width, height, bytes, format, uploadedAt`. There is no address to open: the file is private in Cloudinary, and the server makes a link that works for two minutes after checking who asks.

### `enquiries/{id}/quotations/q{n}`

Written by staff with `enquiries` access. A sent quotation is never edited: a new one replaces it.

| Field | Type | Meaning |
|---|---|---|
| `number` | number | 1, 2, … |
| `status` | text | `sent`, `approved`, `changes-requested`, `declined`, `replaced` |
| `items` | list | `label, amount` |
| `total`, `advance` | number | |
| `expectedBy`, `validUntil` | text | Days |
| `message` | text or null | For the customer |
| `response` | map or null | The customer's answer: `note, at, by` |
| `sentAt`, `sentBy` | time, text | |

### `appointments/{id}`

The visit asked for with a booking, under the same id. A request holds its time, but counts only once staff confirm it.

| Field | Type | Meaning |
|---|---|---|
| `type` | text | `store` or `home` |
| `status` | text | `requested` (shown as Pending), `confirmed`, `reschedule` (Reschedule requested), `completed`, `cancelled` |
| `preferredDate`, `preferredTime` | text | What the customer asked for |
| `confirmed` | map or null | `date, time, place`, set by staff, or by the customer accepting a proposal |
| `proposed` | map or null | Another time: `date, time, note, by` (`staff` or `customer`) |
| `slot` | text or null | The time it holds in `slots` |
| `where`, `area` | text or null | For a home appointment |
| `customer`, `customerUid`, `enquiryId`, `reference`, `purpose`, `note` | | |
| `cancelledBy`, `createdAt`, `updatedAt` | | |

Older records have no `type` and a part of the day (`afternoon`) in place of a time. They are still shown and can still be confirmed.

### `slots/{type_YYYY-MM-DD_HHMM}`

Who holds a time: `type, date, time, holders` (appointment ids), `expiresAt`. A booking, a confirmation or a new time adds its id in the same transaction that saves the appointment. When there are as many holders as the owner allows at once, the next one is refused, so two people never get the last place.

### `questions/{uuid}`

From the contact page: `name, phone, email, text, customerUid, consent, done, createdAt`. The owner can delete one, and closing an account deletes that customer's.

### Old measurement records

Customers are no longer asked for measurements, and nothing writes them any more. What was stored earlier is **still there**: the collection `measurements`, and the fields `measurement` and `measured` on older enquiries. They are shown only on those old requests, to the customer they belong to and to staff, because an outfit may still be cut from them. They are deleted together with an enquiry or an account.

Nothing deletes them by itself. If AFSAIRA decides that they should go, this is the plan. It needs the owner's clear yes, and no step has been carried out:

1. Finish or cancel every order that was cut from such figures.
2. Export the database (Google Cloud > Firestore > Import/Export), and keep the export where only the owner can open it.
3. Count the records in `measurements` and the enquiries that hold `measurement` or `measured`, and agree on that number in writing.
4. Write a small script that deletes exactly those, first in a mode that only lists them. Try it on a copy of the project.
5. Run it, count again, and delete the export once the time you agreed has passed.

## Orders and money

### `orders/{id}`

Two kinds share this collection, so that payments, delivery, receipts and tracking work the same way.

**A shop order** (`kind: "shop"`) has an id made in the browser, so a repeat is recognised. Besides the fields below it holds:

| Field | Type | Meaning |
|---|---|---|
| `items` | list | `product, name, size, colour, quantity, price, amount, picture`, copied when it was ordered, and one for the delivery fee |
| `subtotal`, `deliveryFee`, `total` | number | Worked out on the server |
| `payBy` | text | `online` or `cod` |
| `holdUntil` | time | Until when unpaid pieces are kept. After that the scheduled job asks Razorpay once more, then cancels the order and puts them back |
| `restockedAt` | time | When the pieces went back on sale, so that it happens once |

It goes from `awaiting-advance` (online, not paid yet) or `confirmed` to `ready`, `dispatched` and `delivered`.

**A stitching order** has the id of its enquiry. It is made only when the signed-in customer approves a quotation that is still valid. Staff cannot approve for them.

| Field | Type | Meaning |
|---|---|---|
| `reference`, `customerUid`, `quotationId` | text | |
| `stage` | text | `awaiting-advance`, `confirmed`, `cutting`, `stitching`, `finishing`, `quality-check`, `ready`, `dispatched`, `delivered`, or `cancelled` |
| `history` | list | `stage, at` |
| `garment`, `items`, `total`, `advance` | | Copied from what was approved, so a later change cannot alter the agreement |
| `paid` | number | Always changed together with a payment |
| `address`, `contact` | map | Where to send it, and whom to reach |
| `agreed` | map | `terms`, `privacy` (versions) and `at` |
| `expectedBy` | text | Day |
| `whatsapp` | true or false | Whether they want updates there |
| `delivery` | map | `method, courier, tracking` |
| `parcel`, `pastParcels` | map, list | Shiprocket booking, step by step |
| `quality` | list | Every quality check: `passed, checks, note, backTo, by, at`. Staff only |
| `balanceReleased` | map | Lets an outfit leave before the balance is paid: `reason, by, at`. Staff only |
| `cancelled`, `advanceWaivedBy`, `staffNote` | | Staff only |
| `checkout` | map | An online payment that is open now: `id, amount`, and `waiting` while the bank is still busy with it |
| `receipts` | number | How many receipt numbers have been given out |
| `startedAt` | time | When work first began, and the customer was told |
| `erasedAt` | time | When the personal details were deleted on request. The order cannot be reopened after that |
| `createdAt`, `updatedAt` | time | |

### `payments/{id}`

Money received or returned. Never deleted: a wrong entry is crossed out in `voided` (`at, by, reason`).

`order`, `reference`, `name`, `kind` (`received` or `refund`), `amount`, `method`, `paidOn`, `note`, `by`, `byUid`, `razorpayOrder`, `refundOf`, `createdAt`, and:

| Field | Type | Meaning |
|---|---|---|
| `receipt` | text | Number of the receipt, such as `AF-2345678-1`. Never used twice |
| `part` | text or null | `advance` or `balance`. Null for a refund |
| `way` | text or null | Online only: `upi`, `card`, `netbanking`, `wallet`, `emi` or `paylater` |
| `test` | true or false | Made with Razorpay's test keys, so no real money moved |
| `refunds` | map | By Razorpay's refund number: `amount, state, on`. The state is `pending`, `processed` or `failed`. A processed refund also gets a payment record of its own, and only that changes `paid` |
| `refundCheckAt` | time | When to ask Razorpay again about a pending refund |

The id of an online payment or refund is Razorpay's own number, so it cannot be recorded twice. Card, bank and UPI details never reach us.

### `checkouts/{razorpayOrder}`

Started online payments, so that each is checked with Razorpay until it is settled: `order, uid, amount, paidBy, checkAt, createdAt`.

## Pictures on the way in

### `uploadPermits/{scrambled code}`

Permission for one browser to upload, given only after the customer agrees. The browser holds the secret in a cookie that page scripts cannot read, and the database holds only its SHA-256 code. One permit covers 40 pictures and lasts 48 hours.

`consent` (`given, policy, at`), `uploads` (number), `expiresAt` (time).

### `uploads/{uuid}`

One reference picture. `permit` ties it to the browser that sent it: nobody else can use or remove it.

`publicId, width, height, bytes, format, consent, permit, usedBy` (enquiry id or null), `removing`, `createdAt`, `expiresAt` (one day ahead, null once an enquiry uses it).

The scheduled job, or the next upload, deletes the file in Cloudinary first and then the record. Otherwise the file would be left behind.

## The website's own content

`gallery/{id}`: `picture, caption, occasion, published, position`. Changed by staff with `website` access.

`settings/{name}`: `values`, `by`, `updatedAt`. Checked by `backend/src/shared/settings.ts`; a missing or broken document falls back to safe defaults.

| Name | Holds | Who changes it |
|---|---|---|
| `store` | Phone, WhatsApp, email, address, hours, Instagram, map | Owner |
| `shop` | Whether it takes orders, cash on delivery and its limit, delivery fee, free from, all of India or only the areas | Owner |
| `areas` | Service areas and the PIN codes they begin with | Owner |
| `notifications` | Messages that are switched off | Owner |
| `booking` | Days, times and places for store and home, notice, days ahead, days off | `enquiries` |
| `homepage` | Words, banner, film, poster, sections | `website` |
| `gallery` | Slideshow on or off, seconds | `website` |
| `quotations` | Usual terms of a quotation | Owner |
| `schedule` | When the scheduled job last ran | The job |

## Behind the scenes

| Collection | Holds | Lifetime |
|---|---|---|
| `messages` | Emails, WhatsApp messages and n8n events waiting or sent. Names and numbers are looked up only when sending | 90 days |
| `enquiryKeys` | A code made from an enquiry's answers, and the enquiry it led to. Recognises the same answers sent again | 1 day |
| `webhookEvents` | Which events from Razorpay were dealt with: `body` (a SHA-256 code of the message), `event`, `at`. Nothing from the message itself | 30 days |
| `rateLimits` | How often something was tried, under a scrambled code. No internet address or number is stored | Up to 2 days |

## Protection against spam and repeats

| Check | Limit |
|---|---|
| Requests from other websites | Refused |
| Hidden field that only automated senders fill in | Refused |
| Fields we do not know, or values outside their limits | Refused |
| Links in the name | Refused |
| Same enquiry id, or the same answers within a day | Returns the first reference, saves nothing |
| Bookings | 5 an hour from one connection, 6 a day for one mobile number, 120 an hour in all |
| Shop orders | 8 an hour for one account, 400 an hour in all |
| Pictures | 40 an hour from one connection, 40 for one permit, 600 an hour in all |
| Sign-in | 60 an hour from one connection, besides Firebase's own limits |

A connection is one IPv4 address, or one whole IPv6 home network (/64).

## Deleting somebody's information

Only the owner can do it, in the admin area. The code is `backend/src/services/admin/privacy.ts`.

| Action | What goes | What stays |
|---|---|---|
| Delete an enquiry that has no order | Its pictures at Cloudinary, measurements, appointment, messages, quotations and the enquiry itself | A line in `activity` with the reference and no name |
| The same, with a delivered or cancelled order | Pictures, measurements, appointment, messages, notes, wishes, questions and answers | The order, its quotation, payments, name, mobile number and address, for the accounts |
| Close an account | The sign-in, the profile, and every enquiry as above. Kept orders lose their link to the account | As above |

An order in progress has to be delivered or cancelled first. Pictures go before the records, so if Cloudinary does not answer, nothing is lost and the same button finishes the job later. Backups, and the copies at other services, are not reached.

## Indexes and expiry

`firestore.indexes.json` holds the indexes. Records in `rateLimits`, `messages`, `uploadPermits`, `enquiryKeys`, `slots` and `webhookEvents` carry `expiresAt`. The website deletes them itself (`backend/src/services/expired.ts`): with the scheduled job, and a few after each enquiry and sign-in. Firestore could do this too, but only on a paid plan. Until a record is gone, the server checks the time itself wherever it matters.

## Changing the model

1. Forms and requests are checked by zod schemas: `backend/src/shared/booking`, `backend/src/shared/shop`, `backend/src/shared/settings.ts`, `backend/src/shared/orders/schema.ts`, `backend/src/shared/admin/shapes.ts`. Change these first.
2. Ids of garments, measurements, statuses and stages are stored. Change their wording freely, never the ids.
3. A new search over two fields needs an index in `firestore.indexes.json`.
4. Update this page, and run `npm test`.
