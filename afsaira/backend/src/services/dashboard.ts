import type { Staff } from "./admin/staff";
import { may } from "./admin/staff";
import { countRequests } from "./admin/enquiries";
import { countFailedMessages } from "./admin/messages";
import { countOrders, receivedThisMonth } from "./admin/orders";
import { listActivity } from "./activity";
import { countAlerts } from "./alerts";
import { countQuestions } from "./questions";
import { database } from "./services";

/** The figures of the admin overview. Every one is counted from saved records, and nothing is estimated. */

const count = async (name: string, field?: string, values?: string[]) => {
  const all = database().collection(name);
  return (await (field && values ? all.where(field, "in", values) : all).count().get()).data().count;
};

const MOST = 5000;
/**
 * Money, kept apart by how sure it is. Online payments were confirmed by Razorpay.
 * Payments by hand were written down by staff. Cash on delivery counts as taken once
 * the parcel has arrived; until then it is only expected.
 */
export async function revenue() {
  const [paid, cash] = await Promise.all([
    database().collection("payments").select("kind", "amount", "method", "voided", "test", "order").limit(MOST).get(),
    database().collection("orders").where("payBy", "==", "cod").select("stage", "total").limit(MOST).get(),
  ]);
  const cashOrders = new Set(cash.docs.map((doc) => doc.id));
  const sum = { online: 0, test: 0, byHand: 0, codDelivered: 0, codExpected: 0 };
  for (const doc of paid.docs) {
    if (doc.get("voided")) continue;
    const amount = (doc.get("kind") === "received" ? 1 : -1) * (doc.get("amount") as number);
    if (doc.get("test") === true) sum.test += amount;
    else if (doc.get("method") === "online") sum.online += amount;
    // Money for a cash order is already counted with the order itself
    else if (!cashOrders.has(doc.get("order") as string)) sum.byHand += amount;
  }
  for (const doc of cash.docs) {
    if (doc.get("stage") === "delivered") sum.codDelivered += doc.get("total") as number;
    else if (doc.get("stage") !== "cancelled") sum.codExpected += doc.get("total") as number;
  }
  return { ...sum, total: sum.online + sum.byHand + sum.codDelivered, partial: paid.size >= MOST || cash.size >= MOST };
}

export async function dashboard(staff: Staff) {
  const [forRequests, forOrders, forMoney, forWebsite] = [may(staff, "enquiries"), may(staff, "orders"), may(staff, "money"), may(staff, "website")];
  const when = <T>(allowed: boolean, work: () => Promise<T>): Promise<T | null> => (allowed ? work() : Promise.resolve(null));
  const [products, orders, stitching, money, requests, making, received, failed, questions, activity, alerts] = await Promise.all([
    when(forWebsite, async () => {
      const [total, published] = await Promise.all([count("products"), database().collection("products").where("published", "==", true).count().get()]);
      return { total, published: published.data().count };
    }),
    when(forOrders || forMoney, async () => {
      const [total, pending, cancelled] = await Promise.all([count("orders"), count("orders", "stage", ["awaiting-advance"]), count("orders", "stage", ["cancelled"])]);
      return { total, pending, cancelled, confirmed: total - pending - cancelled };
    }),
    when(forRequests, async () => {
      const [total, pending, confirmed] = await Promise.all([count("appointments"), count("appointments", "status", ["requested", "reschedule"]), count("appointments", "status", ["confirmed"])]);
      return { total, pending, confirmed };
    }),
    when(forMoney, revenue), when(forRequests, countRequests), when(forOrders || forMoney, countOrders), when(forMoney, receivedThisMonth),
    when(forRequests || forOrders, countFailedMessages), when(forRequests, countQuestions), when(staff.role === "owner", async () => (await listActivity()).entries), countAlerts(staff),
  ]);
  return { totals: { products, orders, stitching, revenue: money }, requests, orders: making, received, failed, questions, activity, alerts };
}
