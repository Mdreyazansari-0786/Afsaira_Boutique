import "server-only";
import type { DocumentSnapshot, Transaction } from "firebase-admin/firestore";
import type { Vars } from "@/content/messages";
import { orderState } from "@/lib/orders/stages";
import { formatRupees, owesBalance } from "../orders";
import { aboutOrder, queue } from "./queue";

/** Which message follows from money or a finished outfit. The same whether Razorpay or a person wrote the payment down. */

/** After a payment. `doc` is the order as it was before; `after` is what has been paid in all. */
export function tellPaid(t: Transaction, doc: DocumentSnapshot, after: number, words: Pick<Vars, "amount" | "left" | "date" | "test">) {
  const stage = orderState(doc.get("stage"));
  const starts = stage === "awaiting-advance" && after >= (doc.get("advance") as number);
  queue(t, starts ? "advance-received" : "payment-received", aboutOrder(doc), words);
  // The last thing the outfit was waiting for
  if (stage === "ready" && owesBalance(doc) && after >= (doc.get("total") as number)) queue(t, "order-ready", aboutOrder(doc));
}

/** After the quality check. An outfit is ready to be sent only once nothing holds it. */
export function tellFinished(t: Transaction, doc: DocumentSnapshot) {
  const left = (doc.get("total") as number) - ((doc.get("paid") as number | undefined) ?? 0);
  const words = { left: left > 0 ? formatRupees(left) : null };
  queue(t, owesBalance(doc) ? "balance-needed" : "order-ready", aboutOrder(doc), words);
}
