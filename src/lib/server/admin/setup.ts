import "server-only";
import { site } from "@/config/site";
import { privacy, refunds, shipping, terms } from "@/content/policies";
import { when } from "../orders";
import { lastHeard } from "../webhook-log";
import { accountsAreOpen, bookingIsOpen, channels, courierService, database, env, paymentsMode, razorpayMode } from "../services";

/**
 * What is connected and what is still missing, for the owner. Names of settings
 * only: a value never leaves the server, not even in part.
 */
type Service = { id: "enquiries" | "accounts" | "payments" | "email" | "whatsapp" | "courier" | "n8n" | "schedule"; state: "on" | "test" | "off"; missing: string[]; hook?: string; events?: readonly string[]; note?: string | null };

const absent = (...names: string[]) => names.filter((name) => !env(name));
const firebase = ["FIREBASE_PROJECT_ID", "FIREBASE_CLIENT_EMAIL", "FIREBASE_PRIVATE_KEY"];
const switchedOn = (name: string, value = "true") => (env(name) === value ? [] : [`${name}=${value}`]);

/** What to tick when the webhook is added in Razorpay. The route handles exactly these. */
const paymentEvents = ["payment.authorized", "payment.captured", "payment.failed", "order.paid", "refund.created", "refund.processed", "refund.failed"];

export async function setupStatus() {
  const ways = channels();
  const heard = razorpayMode() === "off" ? null : await lastHeard();
  const lastRun = (await database().collection("settings").doc("schedule").get()).get("lastRun");
  const running = Boolean(lastRun) && Date.now() - lastRun.toMillis() < 2 * 3_600_000;
  const keys = razorpayMode();
  const paying = paymentsMode();
  const courier = courierService();
  const services: Service[] = [
    { id: "enquiries", state: bookingIsOpen() ? "on" : "off", missing: [...switchedOn("ENQUIRIES_OPEN"), ...absent(...firebase, "CLOUDINARY_URL")] },
    { id: "accounts", state: accountsAreOpen() ? "on" : "off", missing: [...switchedOn("ACCOUNTS_OPEN"), ...absent(...firebase, "FIREBASE_WEB_API_KEY")] },
    {
      id: "payments", state: paying === "live" ? "on" : paying, hook: "/api/hooks/payments",
      missing: [...absent("RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET"), ...switchedOn("PAYMENTS_OPEN", keys === "test" ? "test" : "true")],
      note: keys === "off" ? null : [
        keys === "test" && "These are test keys. Real cards do not work with them.",
        heard ? `The webhook last brought news ${heard.slice(0, 16).replace("T", " at ")} (UTC).` : "The webhook has not brought any news yet.",
      ].filter(Boolean).join(" "),
      events: paymentEvents,
    },
    { id: "email", state: ways.email ? "on" : "off", missing: [...switchedOn("MESSAGES_OPEN"), ...absent("RESEND_API_KEY", "EMAIL_FROM")], note: ways.staff.length ? null : "STAFF_ALERT_EMAILS is empty, so nobody at AFSAIRA is told about new enquiries." },
    { id: "whatsapp", state: ways.whatsapp ? "on" : "off", hook: "/api/hooks/whatsapp", missing: [...switchedOn("MESSAGES_OPEN"), ...absent("WHATSAPP_TOKEN", "WHATSAPP_PHONE_ID", "WHATSAPP_APP_SECRET", "WHATSAPP_VERIFY_TOKEN")] },
    {
      id: "courier", state: courier ? "on" : "off", hook: "/api/hooks/parcels",
      missing: [...switchedOn("COURIER_OPEN"), ...absent("SHIPROCKET_EMAIL", "SHIPROCKET_PASSWORD", "SHIPROCKET_PICKUP_NAME", "SHIPROCKET_PICKUP_PIN")],
      note: courier && !courier.webhookKey ? "SHIPROCKET_WEBHOOK_KEY is empty, so news about parcels arrives only through the scheduled job." : null,
    },
    { id: "n8n", state: ways.n8n ? "on" : "off", missing: [...switchedOn("MESSAGES_OPEN"), ...absent("N8N_WEBHOOK_URL", "N8N_WEBHOOK_SECRET")] },
    {
      id: "schedule", state: running ? "on" : "off", missing: absent("CRON_SECRET"),
      note: lastRun ? `Last ran ${(when(lastRun) ?? "").slice(0, 16).replace("T", " at ")} (UTC).` : "It has not run yet. Without it, unsent messages are not tried again and missed payments are not looked up.",
    },
  ];
  const { contact, social } = site;
  const names = { phone: "Phone", whatsapp: "WhatsApp number", email: "Email", address: "Address", hours: "Opening hours", instagram: "Instagram" };
  const details = { ...contact, ...social };
  return {
    services,
    contact: (Object.keys(names) as (keyof typeof names)[]).filter((key) => !details[key]).map((key) => names[key]),
    policies: [["Privacy Policy", "/privacy", privacy], ["Terms", "/terms", terms], ["Shipping", "/shipping", shipping], ["Refunds", "/refunds", refunds]].map(([name, href, policy]) => ({
      name: name as string, href: href as string, open: (JSON.stringify(policy).match(/\[\[/g) ?? []).length, inForce: Boolean((policy as typeof privacy).effectiveFrom),
    })),
    indexable: env("SITE_INDEXABLE") === "true",
    address: site.url,
  };
}
