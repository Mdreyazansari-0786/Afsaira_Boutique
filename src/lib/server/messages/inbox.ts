import "server-only";
import { createHash } from "node:crypto";
import type { DocumentSnapshot } from "firebase-admin/firestore";
import { database } from "../services";
import { aboutEnquiry, aboutOrder, queue } from "./queue";

/** What comes back from WhatsApp: customers' replies, and whether a message arrived. */

type Incoming = { id?: string; from?: string; type?: string; text?: { body?: string } };
type Delivery = { id?: string; status?: string; errors?: { title?: string; message?: string }[] };

const wantsToStop = (text: string) => /^\W*(stop|unsubscribe|cancel updates|band karo|बंद|रोक)/i.test(text);

/** Everything a number has written about or ordered, newest first. */
async function recordsOf(phone: string) {
  const number = `+${phone.replace(/\D/g, "")}`;
  const [enquiries, orders] = await Promise.all([
    database().collection("enquiries").where("customer.phone", "==", number).limit(100).get(),
    database().collection("orders").where("contact.phone", "==", number).limit(100).get(),
  ]);
  const docs = [...enquiries.docs, ...orders.docs.filter((order) => order.get("kind") === "shop")];
  const time = (doc: DocumentSnapshot) => (doc.get("createdAt") as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
  return docs.sort((a, b) => time(b) - time(a));
}

export async function receive({ id, from, type, text }: Incoming) {
  if (!id || !from) return;
  const docs = await recordsOf(from);
  const said = type === "text" ? (text?.body ?? "").trim() : "";
  if (wantsToStop(said)) {
    // One number can have several enquiries. "STOP" means all of them.
    const batch = database().batch();
    const orders = docs.length ? await database().getAll(...docs.map((doc) => database().collection("orders").doc(doc.id))) : [];
    docs.filter((doc) => doc.get("kind") !== "shop").forEach((doc) => batch.update(doc.ref, { "consent.whatsapp": false, "consent.whatsappChangedAt": new Date() }));
    orders.filter((order) => order.exists).forEach((order) => batch.update(order.ref, { whatsapp: false }));
    await batch.commit();
    return;
  }
  const [latest] = docs;
  // A number we do not know has not written about anything of ours
  if (!latest) return;
  const key = `reply-${createHash("sha256").update(id).digest("hex").slice(0, 40)}`;
  const batch = database().batch();
  queue(batch, "staff-reply", latest.get("kind") === "shop" ? aboutOrder(latest) : aboutEnquiry(latest), { answer: said.slice(0, 1000) || null }, key);
  await batch.commit().catch((error: { code?: number }) => {
    if (error.code !== 6) throw error; // 6: already written, because WhatsApp repeats its news
  });
}

export async function delivered({ id, status, errors }: Delivery) {
  if (!id || status !== "failed") return;
  const found = await database().collection("messages").where("sentId", "==", id).limit(1).get();
  const reason = errors?.[0]?.message ?? errors?.[0]?.title ?? "no reason given";
  await found.docs[0]?.ref.update({ status: "failed", problem: `WhatsApp could not deliver it: ${reason}`.slice(0, 300) });
}
