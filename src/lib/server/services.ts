import "server-only";
import { v2 as cloudinary } from "cloudinary";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const env = (name: string) => process.env[name]?.trim() || undefined;

/**
 * The form accepts enquiries only when AFSAIRA has switched it on AND every
 * service it needs is set up. Otherwise the page says so and nothing is sent.
 */
export function bookingIsOpen() {
  const database =
    env("FIREBASE_PROJECT_ID") &&
    (env("FIRESTORE_EMULATOR_HOST") || (env("FIREBASE_CLIENT_EMAIL") && env("FIREBASE_PRIVATE_KEY")));
  return env("ENQUIRIES_OPEN") === "true" && Boolean(database) && Boolean(env("CLOUDINARY_URL"));
}

export function database() {
  const [app] = getApps();
  if (app) return getFirestore(app);
  const projectId = env("FIREBASE_PROJECT_ID");
  const clientEmail = env("FIREBASE_CLIENT_EMAIL");
  // Hosting dashboards store the key on one line, with \n written out
  const privateKey = env("FIREBASE_PRIVATE_KEY")?.replace(/\\n/g, "\n");
  return getFirestore(
    initializeApp(clientEmail && privateKey ? { projectId, credential: cert({ projectId, clientEmail, privateKey }) } : { projectId }),
  );
}

/** Reads CLOUDINARY_URL by itself. */
export const pictures = cloudinary;
