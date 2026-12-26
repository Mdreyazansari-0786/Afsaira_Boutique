import { initializeApp } from "firebase/app";
import {
  connectAuthEmulator, createUserWithEmailAndPassword, inMemoryPersistence, initializeAuth, sendEmailVerification,
  sendPasswordResetEmail, signInWithEmailAndPassword, type Auth,
} from "firebase/auth";
import type { SignInConfig } from "@/lib/server/services";

/**
 * Loaded only when someone uses a sign-in form. Firebase checks the password;
 * nothing about the sign-in is kept in the browser's storage. Our server
 * exchanges the result for a cookie that scripts cannot read.
 */
let auth: Auth | undefined;

function ready({ apiKey, projectId, emulator }: SignInConfig) {
  if (auth) return auth;
  const app = initializeApp({ apiKey, projectId, authDomain: `${projectId}.firebaseapp.com` });
  auth = initializeAuth(app, { persistence: inMemoryPersistence });
  auth.languageCode = "en";
  if (emulator) connectAuthEmulator(auth, emulator, { disableWarnings: true });
  return auth;
}

export async function signIn(config: SignInConfig, email: string, password: string) {
  const { user } = await signInWithEmailAndPassword(ready(config), email, password);
  return user.getIdToken();
}

export async function register(config: SignInConfig, email: string, password: string) {
  const { user } = await createUserWithEmailAndPassword(ready(config), email, password);
  // If this email fails, the account page offers to send it again
  await sendEmailVerification(user).catch(() => {});
  return user.getIdToken();
}

export const sendReset = (config: SignInConfig, email: string) => sendPasswordResetEmail(ready(config), email);
