import "server-only";
import { v2 as cloudinary } from "cloudinary";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { env, signInConfig } from "./settings";

export * from "./settings";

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
  // Hosting dashboards store the key on one line, with \n written out, and some keep the quotes
  const privateKey = env("FIREBASE_PRIVATE_KEY")?.replace(/^"|"$/g, "").replace(/\\n/g, "\n");
  return initializeApp(clientEmail && privateKey ? { projectId, credential: cert({ projectId, clientEmail, privateKey }) } : { projectId });
}

/** Reads CLOUDINARY_URL by itself. */
export const pictures = cloudinary;
