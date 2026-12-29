import { v2 as cloudinary } from "cloudinary";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { env } from "./settings";

export * from "./settings";

/** What Google's sign-in service answered, such as INVALID_LOGIN_CREDENTIALS. */
export class SignInError extends Error {
  /** Without the explanation that sometimes follows. */
  get code() {
    return this.message.split(" ")[0] ?? "";
  }
}

/** Google's sign-in service, called directly for what the admin library cannot do: check a password and send emails. */
export async function identityToolkit(method: string, body: Record<string, unknown>) {
  const emulator = env("FIREBASE_AUTH_EMULATOR_HOST");
  const apiKey = env("FIREBASE_WEB_API_KEY") ?? "";
  const base = emulator ? `http://${emulator}/identitytoolkit.googleapis.com` : "https://identitytoolkit.googleapis.com";
  const response = await fetch(`${base}/v1/accounts:${method}?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  const answer = (await response.json().catch(() => ({}))) as { idToken?: string; localId?: string; error?: { message?: string } };
  if (!response.ok) throw new SignInError(answer.error?.message ?? `Sign-in service answered ${response.status}`);
  return answer;
}

let chosen = false;
/**
 * The database is asked over ordinary https. Its usual way, gRPC, is often blocked
 * by antivirus programs, office networks and some hosts, and then never answers.
 * The emulator has no key to sign such requests with, so there it stays gRPC
 * unless a throwaway key is given.
 */
export function database() {
  const db = getFirestore(firebase());
  if (!chosen) {
    chosen = true;
    db.settings({ preferRest: env("FIRESTORE_GRPC") !== "true" && Boolean(env("FIREBASE_PRIVATE_KEY")), ignoreUndefinedProperties: false });
  }
  return db;
}
export const users = () => getAuth(firebase());

function firebase() {
  const [app] = getApps();
  if (app) return app;
  const projectId = env("FIREBASE_PROJECT_ID");
  const clientEmail = env("FIREBASE_CLIENT_EMAIL");
  // Hosting dashboards store the key on one line, with \n written out, and some keep the quotes
  const privateKey = env("FIREBASE_PRIVATE_KEY")?.replace(/^"|"$/g, "").replace(/\\n/g, "\n");
  return initializeApp(clientEmail && privateKey ? { projectId, credential: cert({ projectId, clientEmail, privateKey }) } : { projectId });
}

/** Reads CLOUDINARY_URL by itself. */
export const pictures = cloudinary;
