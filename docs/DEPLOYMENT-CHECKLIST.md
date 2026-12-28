# Deployment checklist

Everything that has to be done by hand before AFSAIRA serves real customers. How to do each step is in the [README under "Go live"](../README.md#go-live). What was tested, and what is still wrong, is in [PRODUCTION-READINESS.md](PRODUCTION-READINESS.md).

- **Must**: do not open to customers without it.
- **For that service**: only needed when you switch that service on.
- **Later**: worth doing, but the website can open without it.

Never put a key in the code, a chat, an email or a screenshot.

## 0. Test for free first

No payment card is needed for this. Use invented names and numbers only.

- [ ] Run the website on your own computer with `npm run dev`. `npm run open-website`, further down, connects it to your real accounts.
- [ ] Firebase on the free Spark plan and Cloudinary on its free plan.
- [ ] `npm run live-settings` answers OK on every line, including the Web API key and Cloudinary.
- [ ] Create one account and confirm its email.
- [ ] `npm run make-owner -- THAT-EMAIL`, sign in, and open `/admin`.
- [ ] Run `npm run open-website`, start `npm run dev` again, send one booking with a picture, and find it in `/admin`.
- [ ] Delete the test enquiry and account in `/admin` afterwards.

Vercel's free Hobby plan cannot run this project as it is: it refuses a scheduled job that runs every 10 minutes, and it is only for non-commercial use.

## 1. Keys that have been seen by others

- [ ] **Must** Replace every secret that has ever appeared in a screenshot, chat or email. For each: make a new one, put it in `.env.live` and at Vercel, test, then delete the old one.
  - Firebase: Project settings > Service accounts > Generate new private key. Then delete the old key in Google Cloud > IAM > Service accounts > Keys.
  - Cloudinary: Settings > API Keys > Generate new, then disable the old one.
  - `CRON_SECRET`: any new long random text.
- [ ] **Must** Delete the downloaded key file from Downloads once its values are in `.env.live`, or keep it in a password manager.
- [ ] **Must** Two-step sign-in on the Google, GitHub, Vercel, Cloudinary, Razorpay, Resend, Meta and Shiprocket accounts. Whoever gets into one of these gets past every protection of the website.

## 2. Firebase

- [ ] **Must** Decide whether the test project becomes the real one. A new project for real customers is cleaner, and leaves the old one for testing.
- [ ] **Must** Firestore in Mumbai (`asia-south1`), production mode. The place cannot be changed later.
- [ ] **Must** Publish rules and indexes: `npx firebase-tools@15 deploy --only firestore --project YOUR_PROJECT_ID`
- [ ] **Must** Authentication: only Email/Password switched on.
- [ ] **Must** Authentication > Settings: email enumeration protection on, password of at least 8 characters, your domain under authorised domains.
- [ ] **Must** Authentication > Templates: AFSAIRA's name in the confirmation and password emails. Open both emails once and follow their links.
- [ ] **Must** Move to the Blaze plan and set a budget alert. On Spark the database stops for the rest of the day when the free amount runs out, and there are no backups.
- [ ] **Must** Switch on daily Firestore backups, and restore one into a spare project once, to know that it works. Information you delete stays in old backups until they expire: say so in the Privacy Policy.
- [ ] **Later** In Google Cloud > Credentials, limit the Web API key to the Identity Toolkit and Token Service APIs. This key is public by design.

## 3. Cloudinary

- [ ] **Must** Check that the free plan's storage and traffic are enough, or choose a paid plan.
- [ ] **Must** Send one test picture, then open its address without the signature. It must refuse.
- [ ] **Later** Switch on automatic backup of pictures. Deleted pictures then stay in the backup, so the same note belongs in the Privacy Policy.

## 4. Vercel

- [ ] **Must** Pro plan (there is a free trial). Without it the deployment fails because of the 10-minute job in `vercel.json`.
- [ ] **Must** Import the repository from `main`. Vercel finds Next.js by itself, and `vercel.json` sets Mumbai and the job.
- [ ] **Must** Add the settings below for **Production** only, then redeploy. Previews must never have real keys.
- [ ] **Must** After deploying, open Settings > Cron Jobs and run the job once. `/admin/setup` shows when it last ran.
- [ ] **Must** Add your domain, wait until it shows as valid, and make either the `www` or the plain address the main one.
- [ ] **Must** Set a spending limit and an alert.
- [ ] **Later** An uptime check that tells you when the website is down, and longer logs. Pro keeps logs for one day.

### Settings

| Setting | Needed for | Secret |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | **Must**, once there is a domain: `https://www.your-domain`, without a slash at the end | No |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL` | **Must** | No |
| `FIREBASE_PRIVATE_KEY` | **Must** | **Yes** |
| `FIREBASE_WEB_API_KEY` | **Must**, for accounts | No |
| `CLOUDINARY_URL` | **Must** | **Yes** |
| `CRON_SECRET` | **Must** | **Yes** |
| `ACCOUNTS_OPEN=true` | **Must**. The admin area needs it too | No |
| `ENQUIRIES_OPEN=true` | **Must**, but only once the Privacy Policy is in force | No |
| `MESSAGES_OPEN`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `STAFF_ALERT_EMAILS` | Email | No |
| `RESEND_API_KEY` | Email | **Yes** |
| `PAYMENTS_OPEN`, `RAZORPAY_KEY_ID` | Online payment | No |
| `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Online payment | **Yes** |
| `WHATSAPP_PHONE_ID`, `WHATSAPP_LANGUAGE` | WhatsApp | No |
| `WHATSAPP_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` | WhatsApp | **Yes** |
| `COURIER_OPEN`, `SHIPROCKET_EMAIL`, `SHIPROCKET_PICKUP_NAME`, `SHIPROCKET_PICKUP_PIN` | Couriers | No |
| `SHIPROCKET_PASSWORD`, `SHIPROCKET_WEBHOOK_KEY` | Couriers | **Yes** |
| `N8N_WEBHOOK_URL`, `N8N_WEBHOOK_SECRET` | n8n | **Yes** |
| `SITE_INDEXABLE=true` | The very last step | No |

## 5. Domain and email address

- [ ] **Must** Buy the domain in the business's own name and account, with automatic renewal.
- [ ] **Must** Enter the DNS records Vercel shows. Https then works by itself.
- [ ] **Must** An email address at the domain that somebody reads every day.
- [ ] **For that service** At Resend, verify the domain (SPF and DKIM records) and add a DMARC record, or messages land in spam.

## 6. Outside services

Everything here has been tested only against stand-ins. Each one needs a real test before customers use it.

**Email (Resend).** Strongly advised from the first day: without it nobody is told about a new booking or order, and somebody has to look in `/admin` every day.

- [ ] Account, verified domain, key with permission to send only
- [ ] A test booking reaches both the customer and `STAFF_ALERT_EMAILS`

**Online payment (Razorpay).** Until it is on, record cash, UPI and bank payments by hand in `/admin`.

- [ ] Business checks (KYC) finished. Razorpay looks for finished policies and contact details on the website
- [ ] Test keys on a copy with its own Firebase project: pay, close the window halfway, refund
- [ ] Webhook with the seven events shown in `/admin/setup`
- [ ] Live keys, one small real payment, and its refund

**WhatsApp (Meta).** Until it is on, the WhatsApp buttons in `/admin` open a chat with the words ready.

- [ ] Business verified, a number for it, a permanent system user token
- [ ] Every template from `/admin/setup` approved, word for word
- [ ] Webhook for `messages`, then a message, a reply and STOP

**Couriers (Shiprocket).** Until it is on, enter the courier and tracking number by hand.

- [ ] Checks finished, pickup address saved, wallet filled, API user made
- [ ] Webhook, then one real parcel. There is no test mode

**n8n.** Optional.

- [ ] Webhook that checks `X-Afsaira-Key`

## 7. Business and legal details only AFSAIRA can give

### Shown on the website (`/admin` > Store and shop)

- [ ] **Must** Phone number
- [ ] **Must** WhatsApp number
- [ ] **Must** Email address
- [ ] **Must** Full business address
- [ ] **Must** Opening hours
- [ ] Instagram, if there is one

### For the shop and the diary (`/admin`)

- [ ] **Must** Products: photographs (front, back, detail), true descriptions and fabric, prices, sizes, colours, and the pieces you have really counted
- [ ] **Must** Delivery fee, where you deliver, and whether you take cash on delivery
- [ ] **Must** Appointment days and times for the store and for home visits, and the PIN codes you go to
- [ ] Your campaign film and its still picture, under Homepage
- [ ] Tick "The shop takes orders" only after the policies are in force and payments are tested

### For the policies (`src/content/policies.ts`)

India's e-commerce rules ask a website to show who runs it, where, and who answers complaints.

- [ ] **Must** Registered business name, and what kind of business it is
- [ ] **Must** GSTIN, or confirmation that you are not registered
- [ ] **Must** Grievance officer: name, role, email and phone. Complaints are acknowledged within 48 hours and settled within one month
- [ ] **Must** How you check that a parent or guardian agreed, before keeping details for a girl's outfit
- [ ] **Must** How long you keep enquiries that lead nowhere, pictures, and accounts records. Also whether the measurement records from the earlier form should go ([plan](DATA-MODEL.md#old-measurement-records))
- [ ] **Must** How many days you take to answer a request about personal information
- [ ] **Must** Where information is stored and who hosts the website: Vercel, Firebase and Cloudinary, once chosen
- [ ] **Must** How long a quotation stays valid, and when the balance is due
- [ ] **Must** Free alterations: within how many days. What other changes cost
- [ ] **Must** What happens if you damage a customer's fabric
- [ ] **Must** What is refunded at each stage, and within how many days
- [ ] **Must** Delivery: cities or PIN codes, days, cost, number of attempts, damaged parcels
- [ ] **Must** City whose courts hear disputes
- [ ] **Must** A lawyer has read all four policies. Then set `effectiveFrom` in each
- [ ] **Must** An accountant has said what bill or tax invoice you must give. The website's receipts are not tax invoices

India's data protection law (DPDP Act 2023, Rules 2025) applies in full from 13 May 2027. Ask the lawyer to check the policy, the consent wording and the handling of girls' information against it.

### Pictures and words

- [ ] **Must** Your own photographs and film of your own work, with written permission from everyone in them, and from a parent for a girl. Until then the pictures and films are stock marked as samples
- [ ] **Must** Decide what stays on sample pictures. Nothing may look like AFSAIRA's work if it is not
- [ ] Your story, and portraits of Naseem Ansari and Roshni
- [ ] Real customer words, with their permission. Until then that part stays marked as a placeholder

## 8. People

- [ ] **Must** The owner has access (`npm run make-owner`). Everyone else has only the areas they need, with their own account
- [ ] **Must** Somebody looks at `/admin` every working day
- [ ] **Must** The owner knows how to delete a customer's information: Stitching requests or Customers > "If they ask you to delete their information"
- [ ] **Must** Copies outside the website are deleted by hand: WhatsApp chats, emails, Resend, Razorpay, Shiprocket and n8n
- [ ] **Must** A plan for the day something leaks: who changes the keys, who tells customers and the Data Protection Board

## 9. The last day

- [ ] `npm run check` and `npm run test:backend` pass, and the check on GitHub is green
- [ ] `/admin/setup` has nothing left under "Before launch"
- [ ] On the real website, on a real phone: buy a piece from bag to delivery; and book a visit, get it confirmed, then quotation, approval, payment, every stage, delivery, receipt
- [ ] Also on a real phone: homepage film and 3D, menu, both themes, the booking form, the gallery slideshow
- [ ] Wrong password, a stranger's reference number and `/admin` as a customer are all refused
- [ ] Delete the test records
- [ ] `ENQUIRIES_OPEN=true`, then `SITE_INDEXABLE=true`, then redeploy
- [ ] Give `https://YOUR-DOMAIN/sitemap.xml` to Google Search Console
- [ ] Share the address in a WhatsApp chat: picture, title and text appear

## If something goes wrong

| Problem | Do this |
|---|---|
| A new version is broken | Vercel > Deployments > the last good one > Promote to Production |
| The shop must stop | `/admin` > Store and shop, untick "The shop takes orders". It works at once |
| Bookings must stop | `ENQUIRIES_OPEN=false`, redeploy. The form then says that it is closed |
| Payments must stop | `PAYMENTS_OPEN=false`, redeploy. Leave the keys, so that money on its way is still recorded |
| A member of staff leaves | `/admin` > Staff > remove access. It ends at once |
| A key has leaked | Section 1, then look through Staff > Recent changes |
