// Prepares this computer: writes backend/.env and frontend/.env.local, checks that
// every account answers, and opens bookings, accounts and the shop.
//   npm run setup                                       uses the settings of the earlier website, if they are here
//   npm run setup -- "path/to/the-key-file.json"        with a private key file from Firebase
// It can be run as often as you like: what you filled in stays. Nothing secret is printed.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";

const backend = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const frontend = resolve(backend, "../frontend");
const repository = resolve(backend, "../..");
const FILE = join(backend, ".env");
const WEBSITE = join(frontend, ".env.local");
const given = process.argv.slice(2).find((one) => !one.startsWith("--"));
const offline = process.argv.includes("--offline");

const stop = (message) => {
  console.error(`\n${message}\n`);
  process.exit(1);
};
const read = (path) => (existsSync(path) ? readFileSync(path, "utf8") : null);

/** Changes one setting and leaves every other line as it is. */
const first = !existsSync(FILE);
let text = read(FILE) ?? readFileSync(join(backend, ".env.example"), "utf8");
const set = (name, value) => {
  const line = `${name}=${value}`;
  const found = new RegExp(`^${name}=.*$`, "m");
  text = found.test(text) ? text.replace(found, () => line) : `${text.trimEnd()}\n${line}\n`;
};
const has = (name) => Boolean(parseEnv(text)[name]);
const known = new Set(Object.keys(parseEnv(readFileSync(join(backend, ".env.example"), "utf8"))));

// The settings of the website before it was split in two. They are only read, never changed or removed.
const from = [];
for (const name of [".env.live", ".env.local"]) {
  const old = read(join(repository, name));
  if (!old) continue;
  let taken = 0;
  for (const [, key, value] of old.matchAll(/^([A-Z][A-Z0-9_]*)=(.+?)\r?$/gm)) {
    // Bookings and accounts open below, once everything answers. Payments, messages and couriers stay as they were
    const kept = key.endsWith("_OPEN") ? !first || /^(ENQUIRIES|ACCOUNTS)_/.test(key) : has(key);
    if (!known.has(key) || kept || !parseEnv(`${key}=${value}`)[key]) continue;
    set(key, value);
    taken++;
  }
  if (taken) from.push(name);
}

if (given) {
  let key;
  try {
    key = JSON.parse(readFileSync(resolve(process.env.INIT_CWD ?? ".", given), "utf8"));
  } catch {
    stop(`Could not read ${given}. Give the path of the .json file that Firebase downloaded, in quotes.`);
  }
  if (key?.type !== "service_account" || !key.project_id || !key.client_email || !key.private_key) {
    stop("This is not a Firebase private key file. Get one under Project settings > Service accounts > Generate new private key.");
  }
  set("FIREBASE_PROJECT_ID", key.project_id);
  set("FIREBASE_CLIENT_EMAIL", key.client_email);
  set("FIREBASE_PRIVATE_KEY", `"${key.private_key.replace(/\r?\n/g, "\\n")}"`);
  if (resolve(process.env.INIT_CWD ?? ".", given).startsWith(repository)) console.log("\nThe key file is inside the project folder. Move it somewhere private, so that it is never uploaded.");
}
if (!has("CRON_SECRET")) set("CRON_SECRET", randomBytes(24).toString("hex"));
writeFileSync(FILE, text, { mode: 0o600 });
if (!existsSync(WEBSITE)) writeFileSync(WEBSITE, readFileSync(join(frontend, ".env.example"), "utf8"));

const values = parseEnv(text);
const projectId = values.FIREBASE_PROJECT_ID;
const results = [];
const isOk = (...names) => names.every((name) => results.some(([one, result]) => one === name && result === "ok"));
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
const place = projectId ? `https://console.firebase.google.com/project/${projectId}` : "https://console.firebase.google.com";
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

if (!offline) {
  console.log("\nChecking your accounts. This can take a minute.");
  const { FIREBASE_CLIENT_EMAIL: clientEmail, FIREBASE_WEB_API_KEY: webKey, CLOUDINARY_URL: cloudinary } = values;
  const privateKey = values.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (projectId && clientEmail && privateKey) {
    const { cert, initializeApp } = await import("firebase-admin/app");
    const { getFirestore } = await import("firebase-admin/firestore");
    let credential, app;
    await check("Firebase key", async () => {
      try {
        credential = cert({ projectId, clientEmail, privateKey });
        await credential.getAccessToken();
      } catch (error) {
        if (/invalid_grant|invalid_client|parse private key/i.test(error.message)) return "not accepted by Google. Check that the date and time of this computer are right. If they are, generate a new private key and run this again with that file";
        throw error;
      }
      app = initializeApp({ projectId, credential });
      db = getFirestore(app);
      // Over ordinary https: antivirus programs and office networks often block the usual way
      db.settings({ preferRest: true });
    });
    if (db) {
      await check("Database", async () => {
        try {
          await db.collection("settings").limit(1).get();
        } catch (error) {
          if (error.code === 5 || /NOT_FOUND|does not exist|has not been used|disabled/.test(error.message)) return `not created yet. Create it at ${place}/firestore`;
          throw error;
        }
      });
      if (isOk("Database")) {
        await check("Database rules", async () => {
          // What a stranger gets. It must be a refusal, because customers' details must never be readable by others.
          const stranger = async () => (await ask(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/settings/schedule`)).status;
          let status = await stranger();
          if (status === 200 || status === 404) {
            const { getSecurityRules } = await import("firebase-admin/security-rules");
            await getSecurityRules(app).releaseFirestoreRulesetFromSource(readFileSync(join(backend, "firestore.rules"), "utf8"));
            for (let tries = 0; tries < 12 && status !== 403; tries++) {
              await wait(5000);
              status = await stranger();
            }
          }
          if (status === 200 || status === 404) return "OPEN TO EVERYONE. Publish firestore.rules now (see README, Set up Firebase)";
          if (status !== 403) throw new Error(`answer ${status}`);
        });
        await check("Saving to the database", async () => {
          const trial = db.collection("settings").doc("connection");
          await trial.set({ at: new Date() });
          const found = (await trial.get()).exists;
          await trial.delete();
          if (!found) return "a trial record was not found again";
        });
        await check("Database indexes", async () => {
          try {
            await db.collection("messages").where("status", "==", "waiting").orderBy("nextAt").limit(1).get();
          } catch (error) {
            if (error.code === 9 || /index/.test(error.message)) return "not published, or still being built. That can take a few minutes. See README, Set up Firebase";
            throw error;
          }
        });
      }
      await check("Sign-in", async () => {
        const { access_token } = await credential.getAccessToken();
        const { status, body } = await ask(`https://identitytoolkit.googleapis.com/admin/v2/projects/${projectId}/config`, { headers: { Authorization: `Bearer ${access_token}` } });
        if (status === 404 || (status === 200 && !body.signIn?.email?.enabled)) return `Email/Password is not switched on yet. Do it at ${place}/authentication/providers`;
        if (status !== 200) throw new Error(body.error?.message ?? `answer ${status}`);
      });
    }
  } else results.push(["Firebase key", 'missing. Run: npm run setup -- "path/to/the-key-file.json"']);

  await check("Web API key", async () => {
    if (!webKey) return `missing. Copy it from ${projectId ? `${place}/settings/general` : "Project settings > General"} into backend/.env, after FIREBASE_WEB_API_KEY=`;
    const { body } = await ask(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(webKey)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    if (/API key/i.test(body.error?.message ?? "")) return "not accepted by Google. Copy it again";
  });
  await check("Cloudinary", async () => {
    if (!cloudinary) return "missing. Copy CLOUDINARY_URL from Cloudinary > API Keys into backend/.env";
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
  const saved = await shop.get();
  if (saved.exists) {
    const { open, cod } = saved.get("values") ?? {};
    return `${open ? "takes orders" : "CLOSED"}, cash on delivery ${cod ? "on" : "OFF"}, as saved before. Change this under Admin > Settings`;
  }
  await shop.create({ values: { open: true, cod: true, codMost: null, deliveryFee: 0, freeFrom: null, everywhere: false }, by: "Set-up script", updatedAt: now });
  await db.collection("activity").add({ at: now, uid: "script", name: "Set-up script", text: "Opened the shop with cash on delivery" });
  return "takes orders, with cash on delivery and free delivery in Delhi NCR. Change this under Admin > Settings";
}

const said = [];
let owners = null;
if (!offline) {
  const safe = isOk("Firebase key", "Database", "Database rules", "Saving to the database");
  const [bookings, accounts] = [safe && isOk("Cloudinary"), safe && isOk("Web API key", "Sign-in")];
  if (bookings) set("ENQUIRIES_OPEN", "true");
  if (accounts) set("ACCOUNTS_OPEN", "true");
  if (bookings || accounts) writeFileSync(FILE, text, { mode: 0o600 });
  const closed = "still closed. Finish what is marked TO DO";
  said.push(["Accounts and admin", accounts ? "open" : closed], ["Custom stitching bookings", bookings ? "open. Each request is saved in Firestore" : closed]);
  said.push(["Ready-to-wear shop", accounts ? await openShop().catch((error) => `could not be opened: ${String(error.message).split("\n")[0].slice(0, 200)}`) : closed]);
  if (accounts) owners = await db.collection("staff").where("role", "==", "owner").limit(1).get().then((found) => found.size, () => null);
}

console.log(`\nSaved in backend/.env${from.length ? ` (with your settings from ${from.join(" and ")})` : ""} and frontend/.env.local. backend/.env holds secrets: keep it on this computer.\n`);
for (const [name, result] of results) console.log(`  ${result === "ok" ? "OK   " : "TO DO"}  ${name}${result === "ok" ? "" : `: ${result}`}`);
const left = results.filter(([, result]) => result !== "ok").length;
if (said.length) {
  console.log("");
  for (const [name, state] of said) console.log(`  ${name}: ${state}.`);
  if (left) console.log(`\n${left} left. Run "npm run setup" again when done.`);
  else console.log(`\nAll good.${owners === 0 ? " Next, make the first administrator: npm run create-admin" : ""}`);
  console.log('Then start both parts, each in its own window: "npm run dev" in backend, and "npm run dev" in frontend.\n');
}
process.exit(left ? 1 : 0);
