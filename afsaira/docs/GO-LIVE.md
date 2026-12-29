# Go live

[DEPLOYMENT-CHECKLIST.md](DEPLOYMENT-CHECKLIST.md) is the complete list to tick off, with every key, account and business detail. The steps are explained here.

Do these in order. Steps 1 to 6 put the website online with accounts, the shop and the admin area. The rest can wait, and the website works without it. `/admin/setup` shows what is connected, what is missing, the webhook addresses and the WhatsApp wording to submit.

Never commit a key or send one in a chat.

### 1. Prepare Firebase and Cloudinary

Follow [Set up Firebase](../README.md#set-up-firebase), until `npm run setup` says OK on every line. For real customers, also:

- Move from the free Spark plan to Blaze. Spark allows about 50,000 reads and 20,000 writes a day, and the database stops answering for the rest of the day if they run out. Blaze also adds backups.
- In Authentication > Settings, keep email enumeration protection on, set a password policy of at least 8 characters, and add your website's address to the authorised domains.
- Under Templates, put AFSAIRA's name in the confirmation and password emails.

### 2. Put the backend online

It is an ordinary Node.js program, so any host that keeps one running will do: Render, Railway, Fly.io, Google Cloud Run or a server of your own. Choose one near Mumbai, and a plan that does not let it sleep.

| Setting at the host | Value |
|---|---|
| Folder | `afsaira/backend` |
| Node.js | 22 or newer |
| Build | `npm ci && npm run build` |
| Start | `npm run start` |
| Health check | `/api/health` |

Then add the settings of your `backend/.env` there, in the host's own page for environment variables, and change these:

| Setting | Value |
|---|---|
| `NODE_ENV` | `production` |
| `FRONTEND_URL` | `https://www.your-domain.com` |
| `BACKEND_PUBLIC_URL` | The address the host gives this server, without `/api` |
| `TRUST_PROXY` | How many proxies stand in front: usually `1`, and `2` when the website passes requests on (step 3). Visitors are counted with it, so a wrong number weakens the limits on sign-in |
| `PORT` | Leave it out if the host sets it |

If the host does let it sleep, have something call `/api/cron` every 10 minutes with the header `Authorization: Bearer YOUR_CRON_SECRET`. It tries unsent messages again, gives unpaid pieces back and looks up missed payments.

### 3. Put the website online

On [Vercel](https://vercel.com): Add New > Project, import `Afsaira_Boutique`, and choose `afsaira/frontend` as the **Root Directory**. Its free plan is only for non-commercial use. Add these settings before the first build:

| Setting | Value |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://www.your-domain.com` |
| `NEXT_PUBLIC_API_URL` | `/api` |
| `BACKEND_URL` | The backend's address with `/api` at the end |
| `SITE_INDEXABLE` | `false` until the last step |

This way the website passes requests on to the backend, and visitors see one address only. Sign-in then works in every browser. No key belongs here.

Each later push to `main` updates it. Search engines are kept out until you allow them.

Instead, the backend can have an address of its own under the same domain, such as `https://api.your-domain.com`. Then set `NEXT_PUBLIC_API_URL` to it with `/api` at the end, leave `BACKEND_URL` out, and set `COOKIE_DOMAIN=.your-domain.com` in the backend. Two addresses under different domains do not work: browsers would not send the sign-in along.

### 4. Look whether they reach each other

Open `https://www.your-domain.com/api/health`. It says `"ok": true`, and what is open.

### 5. Keep it to yourselves

Accounts hold personal details. Until the Privacy Policy is in force, tell nobody the address.

### 6. The administrator

`npm run create-admin` on your computer is enough, because both use the same Firebase project. Sign in at `/admin/login` on the real website.

Add the settings of the steps below to the **backend**, then start it again.

### 7. Email

1. Create an account at Resend and verify your domain there.
2. Fill in `RESEND_API_KEY`, `EMAIL_FROM` and `STAFF_ALERT_EMAILS`, and set `MESSAGES_OPEN=true`.
3. Send yourself a test booking, then look under Messages in the admin area.

### 8. Online payment

1. Create a Razorpay account and finish its business checks (KYC).
2. Add a webhook to `https://YOUR-BACKEND/api/hooks/payments` with a secret you make up, for the events `payment.authorized`, `payment.captured`, `payment.failed`, `order.paid`, `refund.created`, `refund.processed` and `refund.failed`. `/admin/setup` shows them too, and when the webhook last brought news.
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
3. Under Settings > API > Webhooks, add `https://YOUR-BACKEND/api/hooks/parcels` with `SHIPROCKET_WEBHOOK_KEY` as the token.
4. Shiprocket has no test mode. Try it with one real parcel, and cancel it if you do not want to send it.

### 10. WhatsApp

1. Set up the WhatsApp Business Platform in Meta Business Suite. The number you connect there may stop working in the normal WhatsApp app, so consider a separate one.
2. Create the templates listed under `/admin/setup`, word for word, and wait until Meta approves them.
3. Fill in the `WHATSAPP_` settings. Use a permanent system user token, because the one Meta shows first ends after a day.
4. Add a webhook to `https://YOUR-BACKEND/api/hooks/whatsapp` with your `WHATSAPP_VERIFY_TOKEN`, for the field `messages`.

Only customers who ticked the box, or switched it on in their account, get WhatsApp messages. Replying STOP ends them. Other replies reach you as an email alert.

### 11. n8n (optional)

Add a Webhook node that accepts POST and checks the header `X-Afsaira-Key`. Put its address and that key in `N8N_WEBHOOK_URL` and `N8N_WEBHOOK_SECRET`. It gets the event, reference, garment, a link to the admin area and whether it was only a test payment, and no personal details.

### 12. Last checks

- `/admin/setup` has nothing left under "Before launch", and a lawyer has read the policies.
- Your own photographs have replaced the samples.
- Someone has bought a piece, and someone has gone from booking to delivery, once on the real website.
- Then set `SITE_INDEXABLE=true`.
