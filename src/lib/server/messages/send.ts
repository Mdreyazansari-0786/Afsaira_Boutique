import "server-only";
import { Timestamp, type DocumentSnapshot, type QueryDocumentSnapshot } from "firebase-admin/firestore";
import { site } from "@/config/site";
import { customerMessages, isStaffEvent, staffMessages, type CustomerEvent, type MessageEvent, type Vars } from "@/content/messages";
import { channels, database, users, type Channels } from "../services";
import { letter } from "./email";

const messages = () => database().collection("messages");
const MINUTE = 60_000;
/** How long to wait before each new try. After the last one, staff have to look. */
const WAITS = [1, 10, 60, 360].map((minutes) => minutes * MINUTE);
/** Late news is worse than none. */
const TOO_OLD = 48 * 60 * MINUTE;

type Outcome = { sent: string | null } | { failed: string } | { again: string };

/** Sends everything whose time has come. Safe to run twice at once: each message is taken by one run only. */
export async function sendDue(limit = 20) {
  const ways = channels();
  if (!ways.email && !ways.whatsapp && !ways.n8n) return 0;
  const found = await messages().where("status", "==", "waiting").where("nextAt", "<=", Timestamp.now()).orderBy("nextAt").limit(limit).get();
  const results = await Promise.all(found.docs.map((doc) => sendOne(doc, ways)));
  return results.filter(Boolean).length;
}

/**
 * Takes a message for this run. The change is saved only if nobody has touched
 * the message since we read it, so of several runs at once exactly one gets it,
 * and the others move on at once instead of waiting for each other.
 */
async function claim(doc: QueryDocumentSnapshot) {
  // WhatsApp cannot tell a repeat from a new message. If the last try broke off half-way, a person decides.
  const unsure = doc.get("trying") && doc.get("channel") === "whatsapp";
  const change = unsure
    ? { status: "failed", trying: false, problem: UNSURE }
    : { tries: (doc.get("tries") as number) + 1, trying: true, nextAt: Timestamp.fromMillis(Date.now() + 3 * MINUTE) };
  try {
    await doc.ref.update(change, { lastUpdateTime: doc.updateTime });
    return !unsure;
  } catch (error) {
    // Changed or removed by somebody else in the meantime
    if ([5, 9, 10].includes((error as { code?: number }).code ?? 0)) return false;
    throw error;
  }
}

async function sendOne(claimed: QueryDocumentSnapshot, ways: Channels) {
  const { ref } = claimed;
  if (!(await claim(claimed))) return false;
  const tries = (claimed.get("tries") as number) + 1;
  const tooOld = Date.now() - (claimed.get("since") as Timestamp).toMillis() > TOO_OLD;
  const outcome: Outcome = tooOld ? { failed: "It waited too long to still be useful." } : await deliver(claimed, ways).catch((error: Error) => ({ again: error.message }));
  if ("sent" in outcome) await ref.update({ status: "sent", trying: false, sentAt: Timestamp.now(), sentId: outcome.sent, problem: null });
  else if ("failed" in outcome || tries > WAITS.length) await ref.update({ status: "failed", trying: false, problem: ("failed" in outcome ? outcome.failed : outcome.again).slice(0, 300) });
  else await ref.update({ trying: false, problem: outcome.again.slice(0, 300), nextAt: Timestamp.fromMillis(Date.now() + (WAITS[tries - 1] ?? 0)) });
  return "sent" in outcome;
}

const UNSURE = "The connection broke while it was being sent, so it may or may not have arrived.";

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<{ data: Record<string, unknown> } | { failed: string } | { again: string } | { unsure: true }> {
  let response: Response;
  try {
    response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) });
  } catch {
    return { unsure: true };
  }
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (response.ok) return { data };
  const reason = (data.message as string | undefined) ?? (data.error as { message?: string } | undefined)?.message ?? "no reason given";
  const text = `Answered ${response.status}: ${reason}`;
  return response.status === 429 || response.status >= 500 ? { again: text } : { failed: text };
}

/** The latest contact details and consent, read at the moment of sending. */
async function whoFor(doc: DocumentSnapshot) {
  const { kind, id, uid } = doc.get("about") as { kind: "enquiry" | "visit"; id: string; uid: string | null };
  const record = await database().collection(kind === "enquiry" ? "enquiries" : "appointments").doc(id).get();
  const owner = (record.get("customerUid") as string | null | undefined) ?? uid;
  // The account's own email has been confirmed; one typed into a form may hold a mistake
  const account = owner ? await users().getUser(owner).catch(() => null) : null;
  return {
    name: ((record.get("customer.name") as string | undefined) ?? "").split(/\s+/)[0] || "there",
    email: (account?.email ?? (record.get("customer.email") as string | null | undefined)) || null,
    phone: (record.get("customer.phone") as string | undefined) ?? null,
    whatsapp: record.get("consent.whatsapp") === true,
    link: kind === "visit" ? "/account/appointments" : owner ? `/account/enquiries/${id}` : "/track-order",
  };
}

async function deliver(doc: DocumentSnapshot, ways: Channels): Promise<Outcome> {
  const event = doc.get("event") as MessageEvent;
  const channel = doc.get("channel") as "email" | "whatsapp" | "n8n";
  const { kind, id } = doc.get("about") as { kind: "enquiry" | "visit"; id: string };
  const way = ways[channel];
  if (!way) return { again: "This way of sending is switched off." };
  const stored = { ...(doc.get("vars") as Vars), reference: (doc.get("reference") as string | null) ?? "" };
  const adminLink = `${site.url}/admin/${kind === "visit" || event.startsWith("staff-visit") ? "appointments" : `enquiries/${id}`}`;
  // The same for every try of one round, so the other side can recognise a repeat
  const once = `${doc.id}-${doc.get("round")}`;

  if (channel === "n8n") {
    const { url, secret } = ways.n8n as NonNullable<Channels["n8n"]>;
    // No name, number or email: a workflow that needs them opens the link with its own access
    const result = await post(url, { "X-Afsaira-Key": secret }, { id: once, event, at: (doc.get("createdAt") as Timestamp).toDate().toISOString(), record: id, reference: stored.reference || null, garment: stored.garment || null, test: stored.test === true, link: adminLink });
    return "data" in result ? { sent: null } : "unsure" in result ? { again: "n8n did not answer." } : result;
  }

  if (channel === "email") {
    const { api, key, from, replyTo } = ways.email as NonNullable<Channels["email"]>;
    let to: string[];
    let mail: { subject: string; html: string; text: string };
    const keep = (lines: (string | false | null | undefined)[]) => [stored.test && "This is only a test. No real money moved.", ...lines].filter((line): line is string => Boolean(line));
    const title = (subject: string) => (stored.test ? `[Test] ${subject}` : subject);
    if (isStaffEvent(event)) {
      to = ways.staff;
      const { subject, text } = staffMessages[event];
      const vars = { ...stored, name: "" };
      mail = { subject: title(subject(vars)), ...letter({ title: subject(vars), hello: null, text: keep(text(vars)), button: { label: "Open it", href: adminLink }, photo: null, foot: "An alert from the AFSAIRA website to its staff." }) };
    } else {
      const person = await whoFor(doc);
      if (!person.email) return { failed: "There is no email address." };
      to = [person.email];
      const { subject, text, button, photo } = customerMessages[event as CustomerEvent];
      const vars = { ...stored, name: person.name };
      mail = {
        subject: title(subject(vars)),
        ...letter({
          title: subject(vars), hello: `Hello ${person.name},`, text: keep(text(vars)), button: { label: button, href: `${site.url}${person.link}` }, photo,
          foot: `You get this because you asked ${site.fullName} to make something for you. We send these emails only about your own enquiry or order.`,
        }),
      };
    }
    const result = await post(`${api}/emails`, { Authorization: `Bearer ${key}`, "Idempotency-Key": once }, { from, to, ...mail, ...(replyTo && { reply_to: replyTo }) });
    return "data" in result ? { sent: String(result.data.id ?? "") } : "unsure" in result ? { again: "The email service did not answer." } : result;
  }

  const { api, token, phoneId, language } = ways.whatsapp as NonNullable<Channels["whatsapp"]>;
  const person = await whoFor(doc);
  if (!person.whatsapp || !person.phone) return { failed: "The customer does not want WhatsApp updates." };
  const { name, values } = customerMessages[event as CustomerEvent].whatsapp;
  const parameters = values({ ...stored, name: person.name }).map((value) => ({ type: "text", text: value.replace(/\s+/g, " ").trim() || "-" }));
  const result = await post(`${api}/v26.0/${encodeURIComponent(phoneId)}/messages`, { Authorization: `Bearer ${token}` }, {
    messaging_product: "whatsapp", recipient_type: "individual", to: person.phone, type: "template",
    template: { name, language: { code: language }, components: [{ type: "body", parameters }] },
  });
  if ("data" in result) return { sent: String((result.data.messages as { id?: string }[] | undefined)?.[0]?.id ?? "") };
  return "unsure" in result ? { failed: UNSURE } : result;
}
