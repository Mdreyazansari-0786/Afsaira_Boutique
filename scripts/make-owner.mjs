// Gives the first owner access to the admin dashboard. Run it once, on your own
// computer, after that person has created an account and confirmed their email:
//   npm run make-owner -- name@example.com
import { applicationDefault, cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

const email = process.argv[2]?.trim().toLowerCase();
const stop = (message) => {
  console.error(message);
  process.exit(1);
};
if (!email?.includes("@")) stop("Give the email of the account: npm run make-owner -- name@example.com");

const { FIREBASE_PROJECT_ID: projectId, FIREBASE_CLIENT_EMAIL: clientEmail, FIREBASE_PRIVATE_KEY: key } = process.env;
if (!projectId) stop("FIREBASE_PROJECT_ID is missing. Run 'npm run live-settings' first (see README.md, Go live).");
const credential = clientEmail && key ? cert({ projectId, clientEmail, privateKey: key.replace(/\\n/g, "\n") }) : applicationDefault();
initializeApp(projectId.startsWith("demo-") ? { projectId } : { projectId, credential });

const user = await getAuth().getUserByEmail(email).catch((error) => stop(error.code === "auth/user-not-found" ? "There is no account with this email. Create one on the website first." : error.message));
if (!user.emailVerified) stop("This account has not confirmed its email yet. Open the link in the email first.");

const db = getFirestore();
const name = (await db.collection("customers").doc(user.uid).get()).get("name") || email;
const batch = db.batch();
batch.set(db.collection("staff").doc(user.uid), { name, email, role: "owner", areas: [], addedBy: "script", updatedAt: FieldValue.serverTimestamp() });
batch.create(db.collection("activity").doc(), { at: FieldValue.serverTimestamp(), uid: "script", name: "Set-up script", text: `Made ${name} an owner` });
await batch.commit();
console.log(`${name} is now an owner in the project ${projectId}. Open /admin on the website.`);
