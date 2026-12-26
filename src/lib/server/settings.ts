import "server-only";

/** Which services are switched on and what they need, read from the environment. No libraries, so it stays quick to load. */

export const env = (name: string) => process.env[name]?.trim() || undefined;

/**
 * Where to reach an outside service. A stand-in can take its place only with a
 * "demo-" project, so real money, messages and parcels never go to a fake one.
 */
export const isDemo = () => Boolean(env("FIREBASE_PROJECT_ID")?.startsWith("demo-"));
const outside = (setting: string, real: string) => (isDemo() && env(setting)) || real;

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
 * Online payment. "true" works only with live keys and "test" only with test
 * keys, so a test card can never pass for real money by mistake.
 */
export function paymentsMode(): "off" | "test" | "live" {
  const mode = razorpayMode();
  return accountsAreOpen() && env("PAYMENTS_OPEN") === (mode === "live" ? "true" : "test") ? mode : "off";
}
/**
 * Which keys are filled in, whether or not customers can pay now. News about
 * money already on its way must still be written down after the switch is off.
 */
export function razorpayMode(): "off" | "test" | "live" {
  const key = env("RAZORPAY_KEY_ID");
  if (!firebaseIsSetUp() || !key || !env("RAZORPAY_KEY_SECRET") || !env("RAZORPAY_WEBHOOK_SECRET")) return "off";
  return key.startsWith("rzp_live_") ? "live" : key.startsWith("rzp_test_") ? "test" : "off";
}
export const razorpay = () => ({
  api: outside("RAZORPAY_API", "https://api.razorpay.com"),
  script: outside("RAZORPAY_SCRIPT", "https://checkout.razorpay.com/v1/checkout.js"),
  key: env("RAZORPAY_KEY_ID") ?? "", secret: env("RAZORPAY_KEY_SECRET") ?? "", webhookSecret: env("RAZORPAY_WEBHOOK_SECRET") ?? "",
});

/** The ways a message can leave the website. Null means that way is not set up. */
export function channels() {
  const open = env("MESSAGES_OPEN") === "true" && firebaseIsSetUp();
  const [key, from] = [env("RESEND_API_KEY"), env("EMAIL_FROM")];
  const [token, phoneId] = [env("WHATSAPP_TOKEN"), env("WHATSAPP_PHONE_ID")];
  // Without these two, a customer's "STOP" would never reach us, so nothing is sent either
  const [appSecret, verify] = [env("WHATSAPP_APP_SECRET"), env("WHATSAPP_VERIFY_TOKEN")];
  const [url, secret] = [env("N8N_WEBHOOK_URL"), env("N8N_WEBHOOK_SECRET")];
  return {
    email: open && key && from ? { api: outside("RESEND_API", "https://api.resend.com"), key, from, replyTo: env("EMAIL_REPLY_TO") } : null,
    whatsapp: open && token && phoneId && appSecret && verify ? { api: outside("WHATSAPP_API", "https://graph.facebook.com"), token, phoneId, language: env("WHATSAPP_LANGUAGE") ?? "en", appSecret, verify } : null,
    n8n: open && url && secret && (url.startsWith("https://") || isDemo()) ? { url, secret } : null,
    staff: (env("STAFF_ALERT_EMAILS") ?? "").split(",").map((one) => one.trim()).filter(Boolean).slice(0, 10),
  };
}
export type Channels = ReturnType<typeof channels>;

/** Booking couriers through Shiprocket. Null means staff book them by hand. */
export function courierService() {
  const [email, password, pickup, pin] = [env("SHIPROCKET_EMAIL"), env("SHIPROCKET_PASSWORD"), env("SHIPROCKET_PICKUP_NAME"), env("SHIPROCKET_PICKUP_PIN")];
  if (env("COURIER_OPEN") !== "true" || !firebaseIsSetUp() || !email || !password || !pickup || !/^[1-9]\d{5}$/.test(pin ?? "")) return null;
  return { api: outside("SHIPROCKET_API", "https://apiv2.shiprocket.in"), email, password, pickup, pin: pin as string, webhookKey: env("SHIPROCKET_WEBHOOK_KEY") };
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
