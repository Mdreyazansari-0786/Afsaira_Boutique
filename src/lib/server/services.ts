import "server-only";
import { v2 as cloudinary } from "cloudinary";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const env = (name: string) => process.env[name]?.trim() || undefined;

/**
 * The form accepts enquiries only when AFSAIRA has switched it on AND every
 * service it needs is set up. Otherwise the page says so and nothing is sent.
 */
export function bookingIsOpen() {
  return env("ENQUIRIES_OPEN") === "true" && firebaseIsSetUp() && Boolean(env("CLOUDINARY_URL"));
}

/** Sign-in, accounts and tracking. Switched on separately from the form. */
export function accountsAreOpen() {
  return env("ACCOUNTS_OPEN") === "true" && firebaseIsSetUp() && Boolean(env("FIREBASE_WEB_API_KEY"));
}

/**
 * The emulators accept anyone as anybody, so they are allowed only with a
 * "demo-" project, which Firebase guarantees can never reach real data.
 */
export function firebaseIsSetUp() {
  const project = env("FIREBASE_PROJECT_ID");
  if (!project) return false;
  if (env("FIRESTORE_EMULATOR_HOST") || env("FIREBASE_AUTH_EMULATOR_HOST")) return project.startsWith("demo-");
  return Boolean(env("FIREBASE_CLIENT_EMAIL") && env("FIREBASE_PRIVATE_KEY"));
}

/**
 * What the browser needs to sign someone in. The web API key only names the
 * Firebase project and is public by design; it gives no access by itself.
 */
export function signInConfig() {
  const emulator = env("FIREBASE_AUTH_EMULATOR_HOST");
  return { apiKey: env("FIREBASE_WEB_API_KEY") ?? "", projectId: env("FIREBASE_PROJECT_ID") ?? "", emulator: emulator ? `http://${emulator}` : null };
}
export type SignInConfig = ReturnType<typeof signInConfig>;

/** Google's sign-in service, called directly for the one email the admin library cannot send. */
export async function identityToolkit(method: string, body: Record<string, unknown>) {
  const { apiKey, emulator } = signInConfig();
  const base = emulator ? `${emulator}/identitytoolkit.googleapis.com` : "https://identitytoolkit.googleapis.com";
  const response = await fetch(`${base}/v1/accounts:${method}?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  const answer = (await response.json()) as { idToken?: string; error?: { message?: string } };
  if (!response.ok) throw new Error(answer.error?.message ?? `Sign-in service answered ${response.status}`);
  return answer;
}

export const database = () => getFirestore(firebase());
export const users = () => getAuth(firebase());

function firebase() {
  const [app] = getApps();
  if (app) return app;
  const projectId = env("FIREBASE_PROJECT_ID");
  const clientEmail = env("FIREBASE_CLIENT_EMAIL");
  // Hosting dashboards store the key on one line, with \n written out
  const privateKey = env("FIREBASE_PRIVATE_KEY")?.replace(/\\n/g, "\n");
  return initializeApp(clientEmail && privateKey ? { projectId, credential: cert({ projectId, clientEmail, privateKey }) } : { projectId });
}

/** Reads CLOUDINARY_URL by itself. */
export const pictures = cloudinary;
