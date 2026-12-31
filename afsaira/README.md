# AFSAIRA Boutique & Fashion Designer

The website of AFSAIRA, in two programs that work together:

| Folder | What it is | Address on your computer |
|---|---|---|
| [`frontend`](frontend) | The website: shop, custom stitching, accounts and the admin screens. Next.js, TypeScript, Tailwind CSS | http://localhost:3000 |
| [`backend`](backend) | The server: accounts, products, orders, bookings, payments and messages. Node.js, Express, TypeScript, REST API | http://localhost:5000/api |

The website holds no secret and never talks to the database. It asks the backend, and the backend decides. Data is kept in Firebase (Firestore and Authentication), pictures in Cloudinary.

AFSAIRA offers two separate services, and each works without the other:

- **Ready to wear**: product → size and colour → bag → checkout → order.
- **Custom stitching**: design → store visit or home appointment → request → staff confirm it.

## Run it on Windows

You need [Node.js 22](https://nodejs.org) or newer. Open **PowerShell** in the folder that holds this file.

### The first time

If you have run the earlier website on this computer, your settings (`.env.live` and `.env.local` in the folder above this one) are found and used by themselves.

**1. Prepare the backend**

```powershell
cd backend
```
```powershell
npm install
```
```powershell
npm run setup
```

`npm run setup` writes `backend\.env` and `frontend\.env.local`, checks every account and opens accounts, bookings and the shop with cash on delivery. It lists what is left as TO DO and never prints a secret. Run it as often as you like. On a new computer, give it the key file from Firebase (see [Set up Firebase](#set-up-firebase)):

```powershell
npm run setup -- "C:\path\to\the-key-file.json"
```

**2. Make the first administrator**

```powershell
npm run create-admin
```

It asks for a name, an email and a password. See [The first administrator](#the-first-administrator).

**3. Start the backend, and leave this window open**

```powershell
npm run dev
```

**4. Open a second PowerShell window in the same folder, and start the website**

```powershell
cd frontend
```
```powershell
npm install
```
```powershell
npm run dev
```

**5. Open the website**

| Open | For |
|---|---|
| http://localhost:3000 | The website |
| http://localhost:3000/register | A customer account |
| http://localhost:3000/admin/login | The admin area |
| http://localhost:5000/api/health | Whether the backend reaches the database. It names the cause if not |

### Every other time

Two windows. In the first:

```powershell
cd backend; npm run dev
```

In the second:

```powershell
cd frontend; npm run dev
```

After changing a `.env` file, stop the program with Ctrl+C and start it again.

### If something does not work

| What you see | What to do |
|---|---|
| "The website cannot reach its server" | Start the backend, and look at its window |
| "Port 5000 is already in use" | Another program uses it, often an older backend window. Close it, or set another `PORT` in `backend\.env` and the same number in `NEXT_PUBLIC_API_URL` in `frontend\.env.local` |
| "Firebase key was not accepted" | Check that Windows shows the right date and time. If so, make a new key and run `npm run setup -- "path"` |
| "could not reach Firebase" | Internet connection, firewall or antivirus |
| "The free daily limit of the database is used up" | It starts again the next day. The Blaze plan has no such limit |
| "The email or password is not right" at `/admin/login` | There is no such account yet, or its password is another one. Run `npm run create-admin` in `backend` and type the email and a new password |
| "no access to the admin area" | This email is a customer account. In `backend`, run `npm run create-admin name@example.com` with your own email, then sign in again |
| PowerShell says that running scripts is disabled | Use `npm.cmd` in place of `npm` |

### See it with sample data

This needs [Java 21](https://adoptium.net) or newer and no account at all. In `backend`, after `npm install` in both folders:

```powershell
npm run demo
```

It opens the whole website with an invented customer, three pieces for sale with invented prices and stock, orders at every stage and an administrator. The sign-in details are printed when it starts, and so are the emails it would send. Nothing leaves your computer, no money moves, and everything is forgotten when you stop it. Stop your other two windows first.

## The first administrator

Nobody can become an administrator by registering. The only way to the first one is `npm run create-admin`, on a computer that has `backend\.env`. You can also give the email at once: `npm run create-admin name@example.com`.

- A new email gets an account that works at once.
- A customer's confirmed email becomes an administrator. You may type a new password for it, or press Enter to keep the old one.
- An email that was registered but never confirmed gets a new password, because whoever registered it did not prove that it is theirs.
- On a server without a keyboard, set `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` for that one run, and remove them afterwards.

Further staff are added in the admin area under Staff, each with only the access they need. They need an account with a confirmed email first.

## Set up Firebase

The free Spark plan is enough for testing. No payment card is needed.

1. Create a project at [Firebase](https://console.firebase.google.com).
2. **Firestore** > Create database. Choose Mumbai (`asia-south1`), which cannot be changed later, and production mode.
3. **Authentication** > Sign-in method: switch on Email/Password only.
4. **Project settings > Service accounts > Generate new private key**. Keep the file outside this folder.
5. In `backend`, run `npm run setup -- "C:\path\to\the-key-file.json"`. It also publishes `firestore.rules` if strangers could read the database.
6. Open `backend\.env` and fill in `FIREBASE_WEB_API_KEY` (Project settings > General) and `CLOUDINARY_URL` ([Cloudinary](https://cloudinary.com) > API Keys). Run `npm run setup` again.
7. Publish the indexes, in `backend`:

```powershell
npx firebase-tools@15 login
```
```powershell
npx firebase-tools@15 deploy --only firestore --project YOUR_PROJECT_ID
```

## Settings

Each program has its own file. Both are ignored by Git, and [`backend/.env.example`](backend/.env.example) and [`frontend/.env.example`](frontend/.env.example) explain every line.

| File | Holds |
|---|---|
| `frontend/.env.local` | `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_API_URL` and `SITE_INDEXABLE`. Visitors can read these, so no key belongs here |
| `backend/.env` | Everything secret |

| In `backend/.env` | Needed for |
|---|---|
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_WEB_API_KEY` | Everything that is saved: accounts, orders, bookings |
| `ACCOUNTS_OPEN`, `ENQUIRIES_OPEN` | Switches for accounts with the shop, and for the booking form. `npm run setup` turns them on |
| `CLOUDINARY_URL` | Product pictures and the pictures customers send |
| `MESSAGES_OPEN`, `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `STAFF_ALERT_EMAILS` | Emails to customers and to you |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_LANGUAGE`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` | WhatsApp messages |
| `PAYMENTS_OPEN`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Online payment. `PAYMENTS_OPEN=test` works only with test keys, and every page then says that it is a test |
| `COURIER_OPEN` and the `SHIPROCKET_` settings | Booking couriers |
| `N8N_WEBHOOK_URL`, `N8N_WEBHOOK_SECRET` | n8n (optional) |
| `PORT`, `FRONTEND_URL`, `EXTRA_ORIGINS`, `BACKEND_PUBLIC_URL`, `TRUST_PROXY`, `COOKIE_DOMAIN`, `CRON_SECRET` | Hosting |

A service without its keys stays off and says so. Nothing pretends: an order is paid only when Razorpay says so, and a message counts as sent only when the provider accepted it. New orders and bookings always appear under Admin > Notifications, also without any email service.

## Commands

The same in both folders:

| Command | Does |
|---|---|
| `npm run dev` | Starts it while you work, and follows your changes |
| `npm run build`, then `npm run start` | The fast version, as on a host |
| `npm run lint` | Looks for mistakes |
| `npm run typecheck` | Checks the types |
| `npm run check` | All of these |
| `npm test` | The tests |

Only in `backend`: `npm run setup`, `npm run create-admin`, `npm run demo`, and `npm run share`, which copies the rules for forms and the types of every answer into the website after you change them.

The backend's tests start both built programs with local Firebase emulators and stand-ins for every other service. They need Java 21 or newer, touch no real account, and need `npm run build` in both folders first.

## More to read

| Document | About |
|---|---|
| [docs/API.md](docs/API.md) | Every address of the REST API |
| [docs/ADMIN.md](docs/ADMIN.md) | Running the shop, bookings and staff access |
| [docs/GO-LIVE.md](docs/GO-LIVE.md) | Putting both programs on the internet, payments, email, WhatsApp, couriers |
| [docs/DEPLOYMENT-CHECKLIST.md](docs/DEPLOYMENT-CHECKLIST.md) | The list to tick off before real customers come |
| [docs/PRODUCTION-READINESS.md](docs/PRODUCTION-READINESS.md) | What was tested, and what is still missing |
| [docs/CODE.md](docs/CODE.md) | Where things are in the code, and the design system |
| [docs/DATA-MODEL.md](docs/DATA-MODEL.md) | Every collection in the database |
| [docs/MIGRATION.md](docs/MIGRATION.md) | What moved when the project was split in two |

## Not ready for real customers yet

The policies are drafts, AFSAIRA's contact details and products are missing, and payments, emails, WhatsApp and couriers have been tested only against stand-ins. See [docs/PRODUCTION-READINESS.md](docs/PRODUCTION-READINESS.md).
