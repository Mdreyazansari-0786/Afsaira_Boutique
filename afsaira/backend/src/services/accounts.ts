import type { z } from "@/shared/zod";
import type { loginShape, registerShape } from "@/shared/account";
import { database, identityToolkit, SignInError, users } from "./services";
import { openCustomer, startSession } from "./session";
import { logFailure } from "./request";

/**
 * Opening an account and signing in. Firebase Authentication stores the
 * passwords, scrambled, and checks them. They pass through here once and are
 * never written down or logged.
 */

/** Why Firebase said no, in our own codes. The three at the end need the owner, not the customer. */
const reasons: Record<string, string> = {
  INVALID_LOGIN_CREDENTIALS: "wrong-password", INVALID_PASSWORD: "wrong-password", EMAIL_NOT_FOUND: "wrong-password", INVALID_EMAIL: "wrong-password",
  USER_DISABLED: "blocked", TOO_MANY_ATTEMPTS_TRY_LATER: "too-many",
  "auth/email-already-exists": "email-taken", EMAIL_EXISTS: "email-taken",
  "auth/invalid-password": "weak-password", "auth/invalid-email": "invalid-email", WEAK_PASSWORD: "weak-password", PASSWORD_DOES_NOT_MEET_REQUIREMENTS: "weak-password",
  OPERATION_NOT_ALLOWED: "sign-in-off", PASSWORD_LOGIN_DISABLED: "sign-in-off", CONFIGURATION_NOT_FOUND: "sign-in-off", "auth/operation-not-allowed": "sign-in-off", "auth/configuration-not-found": "sign-in-off",
  "auth/invalid-credential": "bad-key", "auth/insufficient-permission": "bad-key", "app/invalid-credential": "bad-key",
};
export function reasonFor(error: unknown): string | null {
  if (error instanceof SignInError) return reasons[error.code] ?? (/api.?key/i.test(error.message) ? "bad-web-key" : null);
  return reasons[(error as { code?: string } | null)?.code ?? ""] ?? null;
}

async function enter(email: string, password: string) {
  const { idToken, localId } = await identityToolkit("signInWithPassword", { email, password, returnSecureToken: true });
  if (!idToken || !localId) throw new Error("The sign-in service gave no proof.");
  return { idToken, uid: localId };
}

export async function register({ name, email, phone, password }: z.output<typeof registerShape>): Promise<"signed-in" | "created" | string> {
  let uid: string;
  try {
    ({ uid } = await users().createUser({ email, password, displayName: name }));
  } catch (error) {
    const reason = reasonFor(error);
    if (reason) return reason;
    throw error;
  }
  try {
    await openCustomer(uid, { name, phone, agreed: true });
  } catch (error) {
    // Without its record the account would be half made, and its email address taken
    await users().deleteUser(uid).catch(() => {});
    throw error;
  }
  try {
    await startSession((await enter(email, password)).idToken);
    return "signed-in";
  } catch (error) {
    logFailure("Signing in after registration", error);
    return "created";
  }
}

export async function login({ email, password, admin }: z.output<typeof loginShape>): Promise<"signed-in" | string> {
  let proof;
  try {
    proof = await enter(email, password);
  } catch (error) {
    const reason = reasonFor(error);
    if (reason) return reason;
    throw error;
  }
  if (admin) {
    const [staff, user] = await Promise.all([database().collection("staff").doc(proof.uid).get(), users().getUser(proof.uid)]);
    if (!["owner", "staff"].includes(staff.get("role") as string)) return "not-staff";
    if (!user.emailVerified) return "email-unconfirmed";
  }
  // An account from before, or one whose first visit broke off, may have no record yet
  const user = await users().getUser(proof.uid);
  await openCustomer(proof.uid, { name: user.displayName ?? "", phone: null, agreed: false });
  await startSession(proof.idToken);
  return "signed-in";
}

/** Asks Firebase to send its email with a link for a new password. Says nothing about whether the account exists. */
export async function sendReset(email: string) {
  try {
    await identityToolkit("sendOobCode", { requestType: "PASSWORD_RESET", email });
  } catch (error) {
    if (!(error instanceof SignInError) || error.code !== "EMAIL_NOT_FOUND") throw error;
  }
}

/** Asks Firebase to send its confirmation email. */
export async function sendConfirmation(uid: string) {
  const token = await users().createCustomToken(uid);
  const { idToken } = await identityToolkit("signInWithCustomToken", { token, returnSecureToken: true });
  await identityToolkit("sendOobCode", { requestType: "VERIFY_EMAIL", idToken });
}
