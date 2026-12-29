# From one program to two

On 29 December 2026 the website was split into `afsaira/frontend` and `afsaira/backend`. **No data was moved, changed or deleted.** Both versions use the same Firebase project and the same collections, so every account, order and booking is still there.

## What you do once

1. Get the new version (`git pull` in the folder you cloned).
2. Follow "The first time" in the [README](../README.md#the-first-time). `npm run setup` reads your old `.env.live` and `.env.local`, and leaves them as they are.
3. When everything works, you may delete what the old version left in the top folder: `node_modules`, `.next`, `.env.live` and `.env.local`. Keep a copy of the settings until then.

To go back: every earlier version is in the Git history. The last one before the split is commit `c769a76`.

## What moved where

| Before | Now |
|---|---|
| `src/app/api/*` (inside Next.js) | `backend/src/routes` |
| `src/lib/server/*` | `backend/src/services` |
| Rules for forms, statuses, wording of messages | `backend/src/shared`, copied to `frontend/src/shared` by `npm run share` |
| Pages, components, styles, pictures | `frontend/src`, `frontend/public` |
| `firestore.rules`, `firestore.indexes.json`, `firebase.json` | `backend` |
| `tests` | `backend/tests`, and the design check in `frontend/tests` |
| `npm run live-settings`, `npm run open-website` | `npm run setup` in `backend` |
| `npm run make-owner` | `npm run create-admin` in `backend` |
| `npm run demo`, `npm run test:backend` | `npm run demo`, `npm test` in `backend` |
| `.env.live` | `backend/.env` |
| The job in `vercel.json` | The backend does it by itself |

## What did not work before, and why

| Problem | Cause | Now |
|---|---|---|
| `/admin` said "Page not found" | It said so to everybody without access, and there was no sign-in page for staff | `/admin/login`, and a page that explains it to customers |
| No way to become administrator | The script needed an account whose email was already confirmed | `npm run create-admin` makes the account too |
| Ordering was refused | Cash orders needed a confirmed email, and there were only samples, which cannot be bought | A new customer can order at once. Products are added in one form |
| Registration failed without a clear reason | No mobile number or repeated password, and one message for every fault. Probably also the connection to the database, which antivirus programs often block | All fields, one clear message for each, a connection that is not blocked, and `/api/health` that names the cause |
| Staff missed new orders and bookings | They were told only by email, which was not set up | Each one is under Admin > Notifications, with a number in the menu |
| Wrong picture in the browser tab | A drawn placeholder | Made from the original logo |
| Categories could only be changed in code | | Admin > Categories |

## New in the database

| Collection | Holds |
|---|---|
| `alerts` | What staff see under Notifications. Removed after 180 days |
| `settings/categories` | The categories, once somebody changes them |

Nothing else changed its form, so the earlier version could still read everything.
