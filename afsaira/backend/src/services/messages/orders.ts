import type { DocumentSnapshot, Transaction } from "firebase-admin/firestore";
import type { Vars } from "@/shared/content/messages";
import { orderState } from "@/shared/orders/stages";
import { formatRupees } from "@/shared/format";
import { owesBalance } from "../orders";
import { aboutOrder, queue, type About } from "./queue";

/** Which message follows from money or a finished outfit. The same whether Razorpay or a person wrote the payment down. */

/** After a payment. `doc` is the order as it was before; `after` is what has been paid in all. */
export function tellPaid(t: Transaction, doc: DocumentSnapshot, after: number, words: Pick<Vars, "amount" | "left" | "date" | "test">) {
  const stage = orderState(doc.get("stage"));
  if (doc.get("kind") === "shop") {
    queue(t, "payment-received", aboutOrder(doc), words);
    if (stage === "awaiting-advance" && after >= (doc.get("advance") as number)) tellOrdered(t, aboutOrder(doc), { amount: words.amount, test: words.test });
    return;
  }
  const starts = stage === "awaiting-advance" && after >= (doc.get("advance") as number);
  queue(t, starts ? "advance-received" : "payment-received", aboutOrder(doc), words);
  // The last thing the outfit was waiting for
  if (stage === "ready" && owesBalance(doc) && after >= (doc.get("total") as number)) queue(t, "order-ready", aboutOrder(doc));
}

/** A shop order that counts: paid online, or to be paid at the door. */
export function tellOrdered(t: Transaction, about: Omit<About, "kind">, words: Pick<Vars, "amount" | "cod" | "test">) {
  queue(t, "shop-confirmed", { ...about, kind: "shop" }, words);
  queue(t, "staff-order", { ...about, kind: "shop" }, words);
}

/** After the quality check. An outfit is ready to be sent only once nothing holds it. */
export function tellFinished(t: Transaction, doc: DocumentSnapshot) {
  const left = (doc.get("total") as number) - ((doc.get("paid") as number | undefined) ?? 0);
  const words = { left: left > 0 ? formatRupees(left) : null };
  queue(t, owesBalance(doc) ? "balance-needed" : "order-ready", aboutOrder(doc), words);
}
