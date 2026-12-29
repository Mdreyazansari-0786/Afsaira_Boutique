import { Timestamp, type DocumentSnapshot } from "firebase-admin/firestore";
import { messageNames, type MessageEvent } from "@/shared/content/messages";
import type { ActionData } from "@/shared/admin/shapes";
import { record } from "../activity";
import { adminPage } from "../messages/links";
import { sendDue } from "../messages/send";
import { when } from "../orders";
import { channels, database } from "../services";
import { readPage } from "./list";
import type { Staff } from "./staff";

const messages = () => database().collection("messages");
const ways = { email: "Email", whatsapp: "WhatsApp", n8n: "n8n" } as const;

const row = (doc: DocumentSnapshot) => ({
  id: doc.id,
  name: messageNames[doc.get("event") as MessageEvent] ?? "Message",
  way: ways[doc.get("channel") as keyof typeof ways],
  reference: (doc.get("reference") as string | null) ?? null,
  href: adminPage(doc.get("about.kind"), doc.get("about.id"), doc.get("event")),
  status: doc.get("status") as "waiting" | "sent" | "failed" | "off" | "unset",
  problem: (doc.get("problem") as string | null | undefined) ?? null,
  at: when(doc.get("sentAt") ?? doc.get("createdAt")),
});

export async function listMessages(failedOnly: boolean, after?: string) {
  const query = failedOnly ? messages().where("status", "==", "failed") : messages();
  const { docs, more } = await readPage(messages(), query, after);
  return { rows: docs.map(row), more };
}

export const countFailedMessages = async () => (await messages().where("status", "==", "failed").count().get()).data().count;

/** The enquiry a message belongs to, if any. */
const aboutWhat = (doc: DocumentSnapshot) => (["enquiry", "shop"].includes(doc.get("about.kind")) ? (doc.get("about.id") as string) : null);

/** Not sent, and nothing will happen by itself. */
const isStuck = (doc: DocumentSnapshot) => ["failed", "unset"].includes(doc.get("status") as string);

export async function retryMessage(staff: Staff, { message }: ActionData<"message.retry">) {
  const result = await database().runTransaction(async (t) => {
    const doc = await t.get(messages().doc(message));
    if (!doc.exists) return "not-found";
    if (!isStuck(doc)) return "changed";
    if (!channels()[doc.get("channel") as keyof typeof ways]) return "channel-off";
    const now = Timestamp.now();
    t.update(doc.ref, { status: "waiting", tries: 0, round: (doc.get("round") as number) + 1, since: now, nextAt: now });
    record(t, staff, `Sent a message again${doc.get("reference") ? ` for ${doc.get("reference")}` : ""}`, aboutWhat(doc));
    return "saved";
  });
  if (result === "saved") await sendDue();
  return result;
}

/** Takes a failed message off the list, for example when the customer has been told another way. */
export async function dropMessage(staff: Staff, { message }: ActionData<"message.drop">) {
  return database().runTransaction(async (t) => {
    const doc = await t.get(messages().doc(message));
    if (!doc.exists) return "saved";
    if (!isStuck(doc)) return "changed";
    t.delete(doc.ref);
    record(t, staff, `Removed an unsent message${doc.get("reference") ? ` for ${doc.get("reference")}` : ""}`, aboutWhat(doc));
    return "saved";
  });
}
