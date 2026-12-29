import { Router } from "express";
import { emailShape, loginShape, registerShape } from "@/shared/account";
import { profileShape } from "@/shared/orders/schema";
import { z } from "@/shared/zod";
import { accountsOpen, limit, readBody, refuse, requireCustomer } from "../http/checks";
import { after } from "../http/context";
import { reply } from "../http/reply";
import { route } from "../http/route";
import { login, register, sendConfirmation, sendReset } from "../services/accounts";
import { identify } from "../services/admin/staff";
import { countAlerts } from "../services/alerts";
import { clearSomeExpired } from "../services/expired";
import { saveProfile } from "../services/orders";
import { logFailure } from "../services/request";
import { endSession, getCustomer, type Customer } from "../services/session";

const statusOf: Record<string, number> = { "wrong-password": 401, blocked: 403, "not-staff": 403, "email-unconfirmed": 403, "email-taken": 409, "weak-password": 422, "invalid-email": 422, "too-many": 429 };
const words: Record<string, string> = {
  "wrong-password": "The email or password is not right.",
  blocked: "This account is blocked. Please contact us.",
  "not-staff": "This account has no access to the admin area.",
  "email-unconfirmed": "Confirm your email address first, then sign in here again.",
  "email-taken": "There is already an account with this email. Sign in, or reset your password.",
  "weak-password": "Choose a longer password that is harder to guess.",
  "invalid-email": "Check the email address.",
  "sign-in-off": "Sign-in with email and password is not switched on in Firebase. The owner has to switch it on under Authentication > Sign-in method.",
  "bad-key": "The server's Firebase key was not accepted. The owner has to check backend/.env.",
  "bad-web-key": "The Firebase Web API key was not accepted. The owner has to check FIREBASE_WEB_API_KEY in backend/.env.",
};
/** The three causes that only the owner can remove are also written to the server's log. */
function no(code: string): never {
  if (!(code in statusOf)) logFailure("Sign-in is not set up", new Error(words[code] ?? code));
  return refuse(statusOf[code] ?? 503, code, { message: words[code], ...(code === "email-taken" && { errors: { email: words[code] } }), ...(code === "weak-password" && { errors: { password: words[code] } }) });
}

const view = ({ uid, email, emailVerified, name, phone, address, agreed }: Customer) => ({ uid, email, emailVerified, name, phone, address, agreed });
/** Who is signed in, and what they may do in the admin area. */
export async function me(customer: Customer) {
  const { state, staff } = await identify();
  return { customer: view(customer), staffState: state, staff: staff && { ...staff, alerts: await countAlerts(staff) } };
}

export const auth = Router();
auth.use(accountsOpen);

auth.post("/register", route(async ({ request }) => {
  const details = await readBody(request, registerShape);
  await limit("sign-in", 60, 3000);
  const result = await register(details);
  if (result !== "signed-in" && result !== "created") no(result);
  after(clearSomeExpired);
  return reply(201, { signedIn: result === "signed-in" });
}));

auth.post("/login", route(async ({ request }) => {
  const details = await readBody(request, loginShape);
  await limit("sign-in", 60, 3000);
  const result = await login(details);
  if (result !== "signed-in") no(result);
  after(clearSomeExpired);
  return reply(200, {});
}));

auth.post("/logout", route(async () => {
  endSession();
  return reply(200, {});
}));

auth.get("/me", route(async () => reply(200, await me((await getCustomer()) ?? refuse(401, "signed-out")))));

auth.post("/forgot-password", route(async ({ request }) => {
  const { email } = await readBody(request, emailShape);
  await limit("reset", 10, 200);
  await sendReset(email);
  return reply(200, {});
}));

auth.post("/verify-email", requireCustomer, route(async ({ request, customer }) => {
  await readBody(request, z.strictObject({}));
  if (customer.emailVerified) return reply(200, { verified: true });
  await limit("verify", 3, 200, customer.uid);
  await sendConfirmation(customer.uid);
  return reply(200, {});
}));

auth.put("/profile", requireCustomer, route(async ({ request, customer }) => {
  const details = await readBody(request, profileShape);
  if (!customer.agreed && !details.agreed) refuse(422, "invalid", { errors: { agreed: "Please confirm this to use your account." } });
  await saveProfile(customer.uid, details);
  return reply(200, {});
}));
