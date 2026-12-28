// Prepares the settings of the live website, and checks that the accounts answer.
//   npm run live-settings -- "path/to/the-key-file-from-firebase.json"
//   npm run live-settings                       (checks them again)
//   npm run open-website                        (checks, then opens bookings, accounts and the shop)
// Everything is kept in .env.live on this computer, which Git ignores. Nothing
// secret is printed. Paste the file's contents into your host's settings.
// Opening also writes .env.local, so that "npm run dev" uses the same accounts.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";

const FILE = ".env.live";
const LOCAL = ".env.local";
const [given, offline] = [process.argv.slice(2).find((a) => !a.startsWith("--")), process.argv.includes("--offline")];
const opening = process.argv.includes("--open");
const stop = (message) => {
  console.error(`\n${message}\n`);
  process.exit(1);
};

const template = `# Settings of the live website. Never commit this file or send it to anyone.

# Vercel's own address is used until you have a domain. Then remove the # and fill it in.
# NEXT_PUBLIC_SITE_URL=https://www.your-domain.com
SITE_INDEXABLE=false

# Filled in from the key file
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
# Firebase console > Project settings > General > Web API key
FIREBASE_WEB_API_KEY=

# Cloudinary > API Keys. Looks like cloudinary://key:secret@cloud-name
CLOUDINARY_URL=

# Made up for you
CRON_SECRET=

ACCOUNTS_OPEN=true
# Turn on once the Privacy Policy is finished
ENQUIRIES_OPEN=false
`;

/** Changes one setting and leaves every other line as it is. */
const withSetting = (all, name, value) => {
  const line = `${name}=${value}`;
  const found = new RegExp(`^${name}=.*$`, "m");
  return found.test(all) ? all.replace(found, () => line) : `${all.trimEnd()}\n${line}\n`.trimStart();
};
let text = existsSync(FILE) ? readFileSync(FILE, "utf8") : template;
const set = (name, value) => {
  text = withSetting(text, name, value);
};
const project = resolve(dirname(fileURLToPath(import.meta.url)), "..");

if (given) {
  let key;
  try {
    key = JSON.parse(readFileSync(given, "utf8"));
  } catch {
    stop(`Could not read ${given}. Give the path of the .json file that Firebase downloaded, in quotes.`);
  }
  if (key?.type !== "service_account" || !key.project_id || !key.client_email || !key.private_key) {
    stop("This is not a Firebase private key file. Get one under Project settings > Service accounts > Generate new private key.");
  }
  set("FIREBASE_PROJECT_ID", key.project_id);
  set("FIREBASE_CLIENT_EMAIL", key.client_email);
  set("FIREBASE_PRIVATE_KEY", `"${key.private_key.replace(/\r?\n/g, "\\n")}"`);
  if (resolve(given).startsWith(project)) console.log("\nThe key file is inside the project folder. Move it somewhere private, so that it is never uploaded.");
} else if (!existsSync(FILE)) {
  stop('Start with the key file from Firebase: npm run live-settings -- "path/to/the-key-file.json"');
}
if (!parseEnv(text).CRON_SECRET) set("CRON_SECRET", randomBytes(24).toString("hex"));
writeFileSync(FILE, text, { mode: 0o600 });

const values = parseEnv(text);
const projectId = values.FIREBASE_PROJECT_ID;
const results = [];
const isOk = (...names) => names.every((name) => offline || results.some(([one, result]) => one === name && result === "ok"));
let db;
const check = async (name, work) => {
  try {
    results.push([name, (await work()) ?? "ok"]);
  } catch (error) {
    results.push([name, `could not be checked: ${String(error?.message ?? error).split("\n")[0].slice(0, 200)}`]);
  }
};
const ask = async (url, options = {}) => {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(15_000) });
  return { status: response.status, body: await response.json().catch(() => ({})) };
};
const console_ = `https://console.firebase.google.com/project/${projectId}`;

if (!offline) {
  const { cert, initializeApp } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");
  const { FIREBASE_CLIENT_EMAIL: clientEmail, FIREBASE_WEB_API_KEY: webKey, CLOUDINARY_URL: cloudinary } = values;
  const privateKey = values.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  let credential;
  if (projectId && clientEmail && privateKey) {
    credential = cert({ projectId, clientEmail, privateKey });
    const app = initializeApp({ projectId, credential });
    db = getFirestore(app);
    db.settings({ preferRest: true });
    let reached = false;
    await check("Firebase key", async () => {
      try {
        await credential.getAccessToken();
      } catch (error) {
        if (/invalid_grant|invalid_client/.test(error.message)) return "not accepted by Google. Generate a new private key and run this again with that file";
        throw error;
      }
    });
    if (results.at(-1)[1] === "ok") {
      await check("Database", async () => {
        try {
          await db.collection("settings").limit(1).get();
          reached = true;
        } catch (error) {
          if (error.code === 5 || /NOT_FOUND|does not exist/.test(error.message)) return `not created yet. Create it at ${console_}/firestore`;
          if (/has not been used|disabled/.test(error.message)) return `not created yet. Create it at ${console_}/firestore`;
          throw error;
        }
      });
      if (reached) {
        await check("Database rules", async () => {
          // What a stranger gets. It must be a refusal.
          const stranger = () => ask(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/settings/schedule`);
          let { status } = await stranger();
          if (opening && (status === 200 || status === 404)) {
            // Customers' details must never be readable by others, so the rules go first
            const { getSecurityRules } = await import("firebase-admin/security-rules");
            await getSecurityRules(app).releaseFirestoreRulesetFromSource(readFileSync(resolve(project, "firestore.rules"), "utf8"));
            for (let tries = 0; tries < 12 && status !== 403; tries++) {
              await new Promise((done) => setTimeout(done, 5000));
              ({ status } = await stranger());
            }
          }
          if (status === 200 || status === 404) return "OPEN TO EVERYONE. Publish the rules now (see README, Go live, step 2)";
          if (status !== 403) throw new Error(`answer ${status}`);
        });
        if (opening) {
          await check("Saving to the database", async () => {
            const trial = db.collection("settings").doc("connection");
            await trial.set({ at: new Date() });
            const found = (await trial.get()).exists;
            await trial.delete();
            if (!found) return "a trial record was not found again";
          });
        }
        await check("Database indexes", async () => {
          try {
            await db.collection("messages").where("status", "==", "waiting").orderBy("nextAt").limit(1).get();
          } catch (error) {
            if (error.code === 9 || /index/.test(error.message)) return "not published, or still being built. That can take a few minutes";
            throw error;
          }
        });
      }
      await check("Sign-in", async () => {
        const { access_token } = await credential.getAccessToken();
        const { status, body } = await ask(`https://identitytoolkit.googleapis.com/admin/v2/projects/${projectId}/config`, { headers: { Authorization: `Bearer ${access_token}` } });
        if (status === 404 || (status === 200 && !body.signIn?.email?.enabled)) return `Email/Password is not switched on yet. Do it at ${console_}/authentication/providers`;
        if (status !== 200) throw new Error(body.error?.message ?? `answer ${status}`);
      });
    }
  } else results.push(["Firebase key", "missing. Run this again with the key file"]);

  await check("Web API key", async () => {
    if (!webKey) return `missing. Copy it from ${projectId ? `${console_}/settings/general` : "Project settings > General"} into ${FILE}`;
    const { body } = await ask(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(webKey)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    if (/API key/i.test(body.error?.message ?? "")) return "not accepted by Google. Copy it again";
  });
  await check("Cloudinary", async () => {
    if (!cloudinary) return `missing. Copy CLOUDINARY_URL from Cloudinary > API Keys into ${FILE}`;
    const parts = /^cloudinary:\/\/([^:<>]+):([^@<>]+)@([\w-]+)$/.exec(cloudinary.trim());
    if (!parts) return "not in the form cloudinary://key:secret@cloud-name. Replace the parts in <brackets> too";
    const { status } = await ask(`https://api.cloudinary.com/v1_1/${parts[3]}/ping`, { headers: { Authorization: `Basic ${Buffer.from(`${parts[1]}:${parts[2]}`).toString("base64")}` } });
    if (status === 401 || status === 404) return "the key, secret or cloud name is wrong. Copy it again";
    if (status !== 200) throw new Error(`answer ${status}`);
  });
}

/** The shop starts with cash on delivery, unless its settings have been saved before. */
async function openShop() {
  const shop = db.collection("settings").doc("shop");
  const now = new Date();
  if ((await shop.get()).exists) return "its settings were saved before and stay as they are. Look under Admin > Store and shop";
  await shop.create({ values: { open: true, cod: true, codMost: null, deliveryFee: 0, freeFrom: null, everywhere: false }, by: "Set-up script", updatedAt: now });
  await db.collection("activity").add({ at: now, uid: "script", name: "Set-up script", text: "Opened the shop with cash on delivery" });
  return "takes orders, with cash on delivery and free delivery in Delhi NCR. Change this under Admin > Store and shop";
}

const said = [];
if (opening) {
  const safe = isOk("Firebase key", "Database", "Database rules", "Saving to the database");
  const bookings = safe && isOk("Cloudinary");
  const accounts = safe && isOk("Web API key", "Sign-in");
  if (bookings) set("ENQUIRIES_OPEN", "true");
  if (accounts) set("ACCOUNTS_OPEN", "true");
  said.push(["Bookings", bookings ? "open. Each request is saved in Firestore, under enquiries and appointments" : "still closed. Finish what is marked TO DO"]);
  said.push(["Accounts", accounts ? "open" : "still closed. Finish what is marked TO DO"]);
  let shop = "still closed. It needs accounts";
  if (accounts) shop = offline ? "not looked at" : await openShop().catch((error) => `could not be opened: ${String(error.message).split("\n")[0].slice(0, 200)}`);
  said.push(["Shop", shop]);
  if (safe) {
    writeFileSync(FILE, text, { mode: 0o600 });
    let local = existsSync(LOCAL) ? readFileSync(LOCAL, "utf8") : "# Written by npm run open-website. The website on this computer uses your REAL accounts. Never commit this file.\n";
    for (const [, name, value] of text.matchAll(/^([A-Z][A-Z0-9_]*)=(.+?)\r?$/gm)) {
      // Those two belong to the address customers use
      if (name !== "NEXT_PUBLIC_SITE_URL" && name !== "SITE_INDEXABLE") local = withSetting(local, name, value);
    }
    writeFileSync(LOCAL, local, { mode: 0o600 });
  }
}

console.log(`\nSaved in ${FILE}. It holds secrets: keep it on this computer.\n`);
for (const [name, result] of results) console.log(`  ${result === "ok" ? "OK   " : "TO DO"}  ${name}${result === "ok" ? "" : `: ${result}`}`);
const open = results.filter(([, result]) => result !== "ok").length;
if (opening) {
  console.log("");
  for (const [name, state] of said) console.log(`  ${name}: ${state}.`);
  console.log(`\nStop the website if it is running (Ctrl+C) and start it again: npm run dev\nFor the website your customers use, paste ${FILE} into your host's environment variables and redeploy.${open ? `\n${open} left. Run "npm run open-website" again when done.` : ""}\n`);
} else if (!offline) console.log(open ? `\n${open} left. Run "npm run live-settings" again when done.\n` : `\nAll good. To open bookings, accounts and the shop: npm run open-website\n`);
process.exit(open ? 1 : 0);
