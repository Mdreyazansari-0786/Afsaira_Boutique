// Prepares the settings of the live website, and checks that the accounts answer.
//   npm run live-settings -- "path/to/the-key-file-from-firebase.json"
//   npm run live-settings                       (checks them again)
// Everything is kept in .env.live on this computer, which Git ignores. Nothing
// secret is printed. Paste the file's contents into your host's settings.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";

const FILE = ".env.live";
const [given, offline] = [process.argv.slice(2).find((a) => !a.startsWith("--")), process.argv.includes("--offline")];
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

let text = existsSync(FILE) ? readFileSync(FILE, "utf8") : template;
const set = (name, value) => {
  const line = `${name}=${value}`;
  const found = new RegExp(`^${name}=.*$`, "m");
  text = found.test(text) ? text.replace(found, () => line) : `${text.trimEnd()}\n${line}\n`;
};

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
  const project = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  if (resolve(given).startsWith(project)) console.log("\nThe key file is inside the project folder. Move it somewhere private, so that it is never uploaded.");
} else if (!existsSync(FILE)) {
  stop('Start with the key file: npm run live-settings -- "path/to/the-key-file.json"');
}
if (!parseEnv(text).CRON_SECRET) set("CRON_SECRET", randomBytes(24).toString("hex"));
writeFileSync(FILE, text, { mode: 0o600 });

const values = parseEnv(text);
const projectId = values.FIREBASE_PROJECT_ID;
const results = [];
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
    const db = getFirestore(initializeApp({ projectId, credential }));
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
          const { status } = await ask(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/settings/schedule`);
          if (status === 200 || status === 404) return "OPEN TO EVERYONE. Publish the rules now (see README, Go live, step 2)";
          if (status !== 403) throw new Error(`answer ${status}`);
        });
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

console.log(`\nSaved in ${FILE}. It holds secrets: keep it on this computer.\n`);
for (const [name, result] of results) console.log(`  ${result === "ok" ? "OK   " : "TO DO"}  ${name}${result === "ok" ? "" : `: ${result}`}`);
const open = results.filter(([, result]) => result !== "ok").length;
if (!offline) console.log(open ? `\n${open} left. Run "npm run live-settings" again when done.\n` : `\nAll good. Now paste the contents of ${FILE} into your host's environment variables.\n`);
process.exit(open ? 1 : 0);
