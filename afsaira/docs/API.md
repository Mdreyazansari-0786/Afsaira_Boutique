# REST API

Address on your computer: `http://localhost:5000/api`. The website asks it through one place, `frontend/src/lib/api`.

## How it answers

Everything is JSON, except pictures, files and labels, which are redirects or downloads.

```json
{ "ok": true, "order": "6f0c…", "reference": "AF-2345678" }
```
```json
{ "ok": false, "code": "invalid", "message": "Some answers are missing or wrong. See `errors`.", "errors": { "phone": "Enter a 10-digit mobile number." } }
```

`code` is for programs, `message` for people. What went wrong inside is written to the server's window and never sent.

| Status | Meaning |
|---|---|
| 200, 201 | Done. 201: something new was saved. The database has confirmed it |
| 400 | `unreadable`: not the kind of request expected |
| 401 | `signed-out` |
| 403 | `not-staff`: a customer in the admin API. `not-allowed`: staff without this access. `refused`: from another website |
| 404 | `not-found`, or `no-route` for an address that does not exist |
| 409 | Not possible now, such as `sold-out`, `slot-taken`, `changed` |
| 413, 422, 429 | `too-large`; `invalid` with `errors` for each field; `too-many` tries |
| 502 | `failed`: nothing was saved |
| 503 | `closed`: this part is not switched on |

**Sign-in** is the cookie `afsaira-session`: `httpOnly`, `SameSite=Lax`, and `Secure` on a real host. Firebase checks it on every request. Staff access is read from the database each time.

**Where requests come from.** Requests that change something need an `Origin` that is `FRONTEND_URL` or one of `EXTRA_ORIGINS`. Lists that go on take `?after=` with the `next` of the page before.

In the tables, *customer* means signed in, and a word such as *orders* means staff with that access. The owner may do everything.

## Health

| | Who | |
|---|---|---|
| `GET /health` | anyone | Whether the database and the sign-in service answer, and what is open. 503 with the cause if not |

## Accounts

| | Who | |
|---|---|---|
| `POST /auth/register` | anyone | `name`, `email`, `phone`, `password`, `confirm`, `agreed: true`. 201 and signed in. 409 if the email has an account. It is always a customer account |
| `POST /auth/login` | anyone | `email`, `password`, and `admin: true` on the admin sign-in page, which refuses customers |
| `POST /auth/logout` | anyone | Ends the session |
| `GET /auth/me` | customer | Who is signed in, and their staff access if any |
| `POST /auth/forgot-password` | anyone | `email`. The same answer whether or not there is an account |
| `POST /auth/verify-email` | customer | Sends the confirmation email again |
| `PUT /auth/profile` | customer | Name, mobile number and address |

Passwords are kept and hashed by Firebase Authentication. This server never stores one.

## Ready to wear

| | Who | |
|---|---|---|
| `GET /products` | anyone | Published products. `?category=kurtis`, `?search=` |
| `GET /products/:id` | anyone | One product, by id or by the name in its address |
| `POST /products` | website | `multipart/form-data`: `details` (JSON) and one file `pictures` for each picture |
| `PUT /products/:id` | website | Name, text, price, sizes, colours, categories, featured and so on |
| `DELETE /products/:id` | website | |
| `GET /categories` | anyone | |
| `POST /categories`, `PUT /categories/:id`, `DELETE /categories/:id` | website | `name`, `text`, `shown`. One that is in use cannot be removed |
| `PUT /categories/order` | website | `order`: every id, in the new order |
| `POST /cart/check` | anyone | `products`: ids. Today's prices, stock and ways to pay |
| `POST /orders` | customer | See below |
| `GET /orders/my` | customer | Order history |
| `GET /orders/:id` | customer, orders, money | A customer gets only their own. `?own=true` keeps staff to their own too |
| `DELETE /orders/:id` | customer | Drops an unpaid order and puts its pieces back on sale |
| `POST /payments` | customer | `order`, `amount`: starts a payment with Razorpay |
| `POST /payments/confirm` | customer | What Razorpay's window gave. Counts only after its signature **and** Razorpay's own answer |

An order:

```json
{
  "id": "a new UUID made in the browser",
  "lines": [{ "product": "…", "size": "M", "colour": null, "quantity": 1 }],
  "seen": 6900,
  "payBy": "cod",
  "address": { "name": "…", "phone": "…", "line1": "…", "line2": "", "city": "Noida", "state": "Uttar Pradesh", "pincode": "201301" },
  "note": "", "updates": false, "agreed": true
}
```

The browser sends no price. `seen` is the total on the customer's screen: if today's total is different, the order is refused with `changed`, so nobody pays an amount they did not see. Stock is taken in the same step as the order is saved. The same `id` sent twice makes one order.

## Custom stitching

| | Who | |
|---|---|---|
| `GET /stitching/slots?type=store` | anyone | Free days and times. `store` or `home` |
| `POST /stitching/bookings` | anyone | `id`, `company: ""`, `answers`. 201 with a reference and `status: "requested"`. It is confirmed only by staff |
| `GET /stitching/bookings/my` | customer | |
| `PATCH /stitching/bookings/:id` | customer | `answer`: `accept`, `move` (with `date` and `time`) or `cancel` |
| `POST /stitching/bookings/answer` | anyone | The same without an account, with reference and mobile number |
| `PUT /stitching/pictures` | anyone | Agreement to send pictures. Lets this browser send some |
| `POST /stitching/pictures`, `DELETE /stitching/pictures` | that browser | One reference picture, at most 800 KB, kept privately |

No body measurement is asked for, and one that is sent is refused.

## Other public addresses

| | |
|---|---|
| `GET /site` | Store details, homepage words, gallery settings, service areas |
| `GET /gallery`, `GET /ideas/:id` | Published gallery pictures, and one design to start a booking with |
| `POST /contact` | A question from the contact page |
| `POST /track` | An order by reference and mobile number |

## The customer's other pages

All for the signed-in customer, and only about their own things: `GET /account/enquiries`, `GET /account/enquiries/:id`, `GET /account/receipts/:order/:payment`, `GET /account/pictures/:enquiry/:index`, `POST /account/quotation` (approve or decline), `POST /account/answer`, `POST /account/claim` (add an earlier request to the account), `POST /account/whatsapp`.

## Admin

Without a session 401, for a customer 403.

| | Who |
|---|---|
| `GET /admin/dashboard` | all staff, each with their own part |
| `GET /admin/notifications` | all staff, about their own areas. `?unseen=true` |
| `GET /admin/orders`, `/admin/orders/at?stages=`, `/admin/orders/:id` | orders, money |
| `PATCH /admin/orders/:id/status` | orders. `from` and `to`, or `to: "cancelled"` with a `reason` |
| `GET /admin/labels/:id` | orders |
| `GET /admin/payments`, `/admin/payments.csv`, `/admin/reports` | money |
| `GET /admin/receipts/:order/:payment` | orders, money |
| `GET /admin/stitching/bookings` | requests. `?view=past` |
| `PATCH /admin/stitching/bookings/:id` | requests. `action`: `confirm`, `propose` (each with `date` and `time`), `complete`, `cancel` |
| `GET /admin/enquiries`, `/admin/enquiries/:id`, `/admin/quotations`, `/admin/questions` | requests |
| `GET /admin/pictures/:enquiry/:index` | requests, orders |
| `GET /admin/customers`, `/admin/customers/:id` | requests, orders |
| `GET /admin/products`, `/admin/products/:id`, `/admin/categories`, `/admin/gallery` | website |
| `POST /admin/showcase`, `POST /admin/film` | website. More pictures, and the campaign film |
| `GET /admin/messages` | requests, orders |
| `GET /admin/settings` | website, requests |
| `GET /admin/staff`, `/admin/activity`, `/admin/setup` | owner |
| `POST /admin/actions` | Depends on the action |

`POST /admin/actions` makes every other change: `{ "action": "products.stock", … }`. The names and the access each needs are in `backend/src/services/admin/actions.ts`, and their fields in `backend/src/shared/admin/shapes.ts`.

## News from other services

| | Proves who it is with |
|---|---|
| `POST /hooks/payments` | Razorpay's signature (`RAZORPAY_WEBHOOK_SECRET`) |
| `GET` and `POST /hooks/whatsapp` | `WHATSAPP_VERIFY_TOKEN`, and Meta's signature (`WHATSAPP_APP_SECRET`) |
| `POST /hooks/parcels` | `SHIPROCKET_WEBHOOK_KEY` |
| `GET /cron` | `Authorization: Bearer CRON_SECRET`. Only for hosts that let the server sleep: it does this work by itself every 5 minutes |
