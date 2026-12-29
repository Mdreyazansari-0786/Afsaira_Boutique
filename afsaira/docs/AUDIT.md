# Project audit before the shop transformation

> The audit of 28 December 2026, before the shop was built and before the split into two programs. Kept as a record: the folders it names have moved, see [MIGRATION.md](MIGRATION.md).

Audited on 28 December 2026 at commit `9b0ce38`, before any change. What was then built is in the README.

## 1. What already works (kept)

| Area | State |
| --- | --- |
| Architecture | Next.js App Router, TypeScript, Tailwind 4. Strict Content-Security-Policy per request (`src/proxy.ts`), security headers, one place for colours (`src/styles/tokens.css`). |
| Sign-in | Firebase Authentication with server session cookies, email confirmation, 12-hour limit for staff. |
| Database | Firestore, reached only by the server. `firestore.rules` refuses every direct request. |
| Payments | Razorpay: orders made on the server, signature check, signed webhooks, regular check of open payments, refunds, receipts. An order is never paid because a browser says so. |
| Messages | Email (Resend) and WhatsApp Cloud API behind one queue that stores waiting, sent and failed, with the reason and retries. |
| Delivery | Shiprocket quotes, booking, pick-up, tracking webhook. |
| Admin | Enquiries, quotations, orders, production, delivery, payments, reports, gallery, simple catalogue, staff, set-up. Every change is checked again on the server. |
| Uploads | Private customer pictures and public website pictures in Cloudinary, with size and type checks. |
| Tests | 120 backend tests against the Firebase emulators. |

## 2. What needs visual improvement

- One light background runs through almost every page, so there is little rhythm between sections.
- The hero shows a workshop film behind the shop's name. It does not present fashion or lead to a shop.
- 3D is limited to CSS: the emblem, tilting photographs and a photo ring. There is no real cloth or light.
- The gallery is a plain grid without a slideshow.
- The menu has no moving active mark, and there is no bag, search or wishlist.

## 3. What needs functional improvement

- The catalogue holds one picture, one price "from" and no sizes, colours or stock. Nothing can be bought.
- Appointments have only morning, afternoon or evening. Two customers can be confirmed for the same time.
- Staff cannot propose another time, and "Reschedule requested" does not exist as a status.
- Store address, phone and hours live in code, so the owner cannot change them.
- Homepage words, film and sections can only be changed in code.
- Gallery pictures can be moved to the front but not put in order. Speed and rotation are fixed.

## 4. What leaves the customer's path

- The ten-step form, with its measurement steps, fit questions and measuring guide.
- "My measurements" in the account, and its API.
- The measurement list in the admin menu and the "enter measurements" form for staff.
- The appointment purpose "measurement", and every sentence that asks customers to measure.

Stored measurements are **not** deleted. See "Old measurement records" in `docs/DATA-MODEL.md`.

## 5. New features to build

Shop with ten categories, filters, search and sorting; product pages; bag, wishlist and checkout; online payment and cash on delivery (only when switched on); stock that cannot be sold twice; order history and tracking; short booking form with real time slots, service areas and rescheduling; notifications for bookings, orders and new customers; admin for products, homepage, gallery order and timing, availability and store settings; new visual identity, WebGL silk, slideshow, and page and product motion.

## 6. Missing from outside the code

| Needed | For |
| --- | --- |
| AFSAIRA's campaign film and poster | The hero. A stock film stands in and is marked as a sample. |
| Product photographs, prices, sizes and stock | The shop. Until then it shows sample pictures that cannot be bought. |
| Store address, phone, email, hours | Store visits, contact page and messages. |
| Razorpay account and keys, webhook secret | Online payment. |
| Email service (Resend) key and a verified sender | Every email. |
| WhatsApp Business number, token and approved templates | WhatsApp messages. |
| Shiprocket account | Courier booking. |
| Reviewed policy texts | Selling to the public. |
| Domain and a hosting plan that allows commercial use | Going live. |
