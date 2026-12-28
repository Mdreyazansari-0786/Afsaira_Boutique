import "server-only";
import { Timestamp, type DocumentSnapshot } from "firebase-admin/firestore";
import type { ActionData } from "@/lib/admin/shapes";
import type { Question } from "@/lib/booking/schema";
import { privacy } from "@/content/policies";
import { record } from "./activity";
import { readPage } from "./admin/list";
import type { Staff } from "./admin/staff";
import { queue } from "./messages/queue";
import { when } from "./orders";
import { database } from "./services";

/** Questions sent from the contact page. */
const questions = () => database().collection("questions");

/** Saves a question once, however often it is sent. */
export async function saveQuestion({ id, consent: _consent, company: _company, ...question }: Question, uid: string | null) {
  await database().runTransaction(async (t) => {
    const ref = questions().doc(id);
    if ((await t.get(ref)).exists) return;
    t.create(ref, { ...question, customerUid: uid, done: false, consent: { privacy: true, policy: privacy.effectiveFrom ?? "draft" }, createdAt: Timestamp.now() });
    queue(t, "staff-enquiry", { kind: "question", id, reference: null, garment: "", uid: null, email: null, whatsapp: false });
  });
}

const row = (doc: DocumentSnapshot) => ({
  id: doc.id, name: doc.get("name") as string, phone: (doc.get("phone") as string | null) ?? null, email: doc.get("email") as string, text: doc.get("text") as string,
  done: doc.get("done") === true, by: (doc.get("doneBy") as string | null | undefined) ?? null, at: when(doc.get("createdAt")),
});
export type QuestionRow = ReturnType<typeof row>;

export async function listQuestions(done: boolean, after?: string) {
  const { docs, more } = await readPage(questions(), questions().where("done", "==", done), after);
  return { rows: docs.map(row), more };
}
export const countQuestions = async () => (await questions().where("done", "==", false).count().get()).data().count;

export async function finishQuestion(staff: Staff, { question, done }: ActionData<"question.done">) {
  return database().runTransaction(async (t) => {
    const doc = await t.get(questions().doc(question));
    if (!doc.exists) return "not-found";
    t.update(doc.ref, { done, doneBy: done ? staff.name : null });
    record(t, staff, done ? "Marked a question as answered" : "Opened a question again");
    return "saved";
  });
}

/** For somebody who asks us to delete what they wrote. */
export async function removeQuestion(staff: Staff, { question }: ActionData<"question.remove">) {
  await database().runTransaction(async (t) => {
    const ref = questions().doc(question);
    if (!(await t.get(ref)).exists) return;
    t.delete(ref);
    record(t, staff, "Deleted a question from the contact page");
  });
  return "saved";
}
