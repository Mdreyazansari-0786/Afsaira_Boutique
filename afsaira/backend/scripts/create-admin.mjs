// Makes an administrator (owner). The only way to get the first one: nobody can
// become an administrator by registering on the website.
//   npm run create-admin
//   npm run create-admin name@example.com
// It asks for name, email and password. ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD
// answer instead, for a server without a keyboard. Remove them afterwards.
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";

const stop = (message) => {
  console.error(`\n${message}\n`);
  process.exit(1);
};
const env = (name) => process.env[name]?.trim() || undefined;

const [projectId, clientEmail] = [env("FIREBASE_PROJECT_ID"), env("FIREBASE_CLIENT_EMAIL")];
const privateKey = env("FIREBASE_PRIVATE_KEY")?.replace(/\\n/g, "\n");
const emulator = Boolean(env("FIRESTORE_EMULATOR_HOST") && env("FIREBASE_AUTH_EMULATOR_HOST"));
if (!projectId) stop('Firebase is not set up yet. Run "npm run setup" first.');
if (emulator !== projectId.startsWith("demo-")) stop("The emulators and a real project must not be mixed. Check FIREBASE_PROJECT_ID.");
if (!emulator && !(clientEmail && privateKey)) stop('The Firebase key is missing. Run "npm run setup" first.');
initializeApp(emulator ? { projectId } : { projectId, credential: cert({ projectId, clientEmail, privateKey }) });
const db = getFirestore();
if (!emulator) db.settings({ preferRest: true });

/** Asks a question. A secret answer is not shown while it is typed. */
async function ask(question, { secret = false } = {}) {
  if (!process.stdin.isTTY) stop("Nobody can answer here. Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD.");
  process.stdout.write(question);
  const silent = new Writable({ write: (_chunk, _encoding, done) => done() });
  const lines = createInterface({ input: process.stdin, output: secret ? silent : process.stdout, terminal: true });
  lines.on("SIGINT", () => process.exit(1));
  const typed = await lines.question("");
  lines.close();
  if (secret) process.stdout.write("\n");
  return secret ? typed : typed.trim();
}
const goodPassword = (value) => value.length >= 8 && value.length <= 200 && /\p{L}/u.test(value) && /[^\p{L}]/u.test(value);
async function newPassword({ optional = false } = {}) {
  const ready = process.env.ADMIN_PASSWORD;
  const password = ready || (await ask(optional ? "New password (not shown while you type), or only Enter to keep the old one: " : "Password (not shown while you type): ", { secret: true }));
  if (optional && !password) return null;
  if (!goodPassword(password)) stop("Use at least 8 characters, letters together with a number or a sign. Nothing was changed.");
  if (!ready && password !== (await ask("The same password again: ", { secret: true }))) stop("The two passwords are not the same. Nothing was changed.");
  return password;
}

try {
  const email = (process.argv[2]?.trim() || env("ADMIN_EMAIL") || (await ask("Email of the administrator: "))).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) stop("Check the email address. Nothing was changed.");
  if (process.argv[2]) console.log(`\nMaking ${email} an administrator.`);
  let user = await getAuth().getUserByEmail(email).catch((error) => {
    if (error.code === "auth/user-not-found") return null;
    throw error;
  });
  const said = [];
  let name;
  if (!user) {
    name = env("ADMIN_NAME") ?? (await ask("Name: "));
    if (name.length < 2 || name.length > 80) stop("Give a name. Nothing was changed.");
    user = await getAuth().createUser({ email, password: await newPassword(), displayName: name, emailVerified: true });
    said.push("A new account was made. Sign in with the password you just chose.");
  } else {
    if (user.disabled) stop("This account is blocked in Firebase. Nothing was changed.");
    name = (await db.collection("customers").doc(user.uid).get()).get("name") || env("ADMIN_NAME") || user.displayName || email;
    if (user.emailVerified) {
      // Somebody at the keyboard with the Firebase key may set a new one, for when it was forgotten
      if (process.stdin.isTTY) console.log("\nThis account exists already.");
      const password = process.stdin.isTTY && !process.env.ADMIN_PASSWORD ? await newPassword({ optional: true }) : null;
      if (password) {
        await getAuth().updateUser(user.uid, { password });
        await getAuth().revokeRefreshTokens(user.uid);
      }
      said.push(password ? "The new password replaced the old one." : "The account existed already. Its password was not changed.");
    } else {
      // Whoever registered it never proved that the email is theirs, so their password must not open the admin area
      console.log("\nThis account exists, but its email was never confirmed. Choose a new password for it. The old one stops working.");
      await getAuth().updateUser(user.uid, { password: await newPassword(), emailVerified: true });
      await getAuth().revokeRefreshTokens(user.uid);
      said.push("Its email now counts as confirmed, and the new password replaced the old one.");
    }
  }

  const customer = db.collection("customers").doc(user.uid);
  const batch = db.batch();
  if (!(await customer.get()).exists) {
    batch.create(customer, { name, phone: null, address: null, consent: { privacy: false, policy: "draft" }, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
  }
  batch.set(db.collection("staff").doc(user.uid), { name, email, role: "owner", areas: [], addedBy: "script", updatedAt: FieldValue.serverTimestamp() });
  batch.create(db.collection("activity").doc(), { at: FieldValue.serverTimestamp(), uid: "script", name: "Set-up script", text: `Made ${name} an owner` });
  await batch.commit();
  console.log(`\n${name} is now an administrator in the project ${projectId}.\n${said.join("\n")}\nOpen ${env("FRONTEND_URL") ?? "http://localhost:3000"}/admin/login\n`);
  if (process.env.ADMIN_PASSWORD) console.log("Remove ADMIN_PASSWORD from the settings now.\n");
  process.exit(0);
} catch (error) {
  stop(`It did not work: ${String(error?.message ?? error).split("\n")[0].slice(0, 300)}`);
}
