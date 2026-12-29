import { FieldValue, Timestamp, type DocumentSnapshot } from "firebase-admin/firestore";
import { site } from "@/shared/site";
import type { ActionData } from "@/shared/admin/shapes";
import { parcelStatuses, trackingPage } from "@/shared/orders/parcels";
import type { Address } from "@/shared/orders/schema";
import { orderState } from "@/shared/orders/stages";
import { formatRupees } from "@/shared/format";
import { courier as shiprocket, record } from "./activity";
import type { Staff } from "./admin/staff";
import { aboutOrder, queue } from "./messages/queue";
import { garmentName, moveTo, owesBalance, when } from "./orders";
import { logFailure } from "./request";
import { courierService, database, users } from "./services";
import {
  askForPickup, assignCourier, cancelParcelBooking, courierPrices, createParcel, labelLink, readTracking, Refused, trackParcel, Unsure, type CourierOption, type Size,
} from "./shiprocket";

/**
 * Booking a courier takes several steps outside our database, and one of them
 * costs money. Each step is written down as soon as it is done, so pressing the
 * button again carries on where it stopped and never books a second courier.
 */
type Parcel = {
  state: "quoted" | "booking" | "stuck" | "booked" | "cancelled";
  size: Size; ewaybill: string | null; options: CourierOption[]; quotedAt: Timestamp;
  /** Goes up when a new parcel is needed, because its size or address changed or it was cancelled. */
  attempt: number; lockedUntil?: Timestamp; courier?: CourierOption; shipment?: number; awb?: string; bookedAt?: Timestamp;
  pickup?: string | null; problem?: string | null; status?: number; statusAt?: string | null; checkAt?: Timestamp;
};

const orders = () => database().collection("orders");
const parcelOf = (doc: DocumentSnapshot) => doc.get("parcel") as Parcel | undefined;
const HOUR = 3_600_000;

const cashAtDoor = (doc: DocumentSnapshot) => doc.get("payBy") === "cod" && ((doc.get("paid") as number | undefined) ?? 0) === 0;

/** A booking that was cut off, for example by a restart, counts as stuck once its time is up. */
const stateNow = (p: Parcel | undefined) => (p?.state === "booking" && (p.lockedUntil?.toMillis() ?? 0) < Date.now() ? "stuck" : p?.state);
/** True while a courier is booked, or might be. */
export const hasParcel = (doc: DocumentSnapshot) => ["booking", "stuck", "booked"].includes(parcelOf(doc)?.state ?? "");

export function readParcel(doc: DocumentSnapshot) {
  const p = parcelOf(doc);
  if (!p) return null;
  const meaning = p.status ? parcelStatuses[p.status] : undefined;
  return {
    state: stateNow(p) as Parcel["state"], size: p.size, ewaybill: p.ewaybill, options: p.options, fresh: p.quotedAt.toMillis() > Date.now() - 2 * HOUR,
    courier: p.courier ?? null, awb: p.awb ?? null, link: p.awb ? trackingPage(p.awb) : null, bookedAt: when(p.bookedAt), pickup: p.pickup ?? null, problem: p.problem ?? null,
    status: meaning?.label ?? null, trouble: Boolean(meaning?.problem), collected: Boolean(meaning?.moves),
  };
}

/** Runs one call to Shiprocket and turns a refusal into words for staff. */
async function attemptTo<T>(work: () => Promise<T>): Promise<{ done: T } | { problem: string; unsure: boolean }> {
  try {
    return { done: await work() };
  } catch (error) {
    if (error instanceof Refused) return { problem: error.message, unsure: false };
    if (error instanceof Unsure) return { problem: error.message, unsure: true };
    throw error;
  }
}

/** Asks what each courier costs. Books nothing. */
export async function quoteParcel(staff: Staff, { order, ewaybill, ...size }: ActionData<"parcel.quote">) {
  const ref = orders().doc(order);
  const doc = await ref.get();
  if (!doc.exists) return "not-found";
  const earlier = parcelOf(doc);
  if (orderState(doc.get("stage")) !== "ready" || stateNow(earlier) === "booked" || stateNow(earlier) === "booking") return "changed";
  if ((doc.get("total") as number) >= 50_000 && !ewaybill) return "needs-ewaybill";

  // A broken-off booking may have worked after all. Find out before asking for prices of another one.
  if (stateNow(earlier) === "stuck" && earlier?.shipment) {
    const found = await attemptTo(() => readTracking(earlier.shipment as number));
    if ("problem" in found) return "courier";
    if (found.done) return finishBooking(order, found.done);
  }
  const prices = await attemptTo(() => courierPrices((doc.get("address") as Address).pincode, size, doc.get("total") as number, cashAtDoor(doc)));
  return database().runTransaction(async (t) => {
    const now = await t.get(ref);
    const latest = parcelOf(now);
    if (orderState(now.get("stage")) !== "ready" || stateNow(latest) === "booked" || stateNow(latest) === "booking" || latest?.attempt !== earlier?.attempt) return "changed";
    const failed = "problem" in prices;
    t.update(ref, {
      parcel: {
        state: "quoted", size, ewaybill, options: failed ? [] : prices.done, quotedAt: Timestamp.now(), problem: failed ? prices.problem : null,
        attempt: (latest?.attempt ?? 1) + (latest && (latest.shipment || latest.state !== "quoted") ? 1 : 0),
      } satisfies Parcel,
    });
    record(t, staff, `Asked for courier prices for ${now.get("reference")}`, order);
    return failed ? "courier" : "saved";
  });
}

export async function bookParcel(staff: Staff, { order, courier: chosen, rate }: ActionData<"parcel.book">) {
  const ref = orders().doc(order);
  const claim = await database().runTransaction(async (t) => {
    const doc = await t.get(ref);
    if (!doc.exists) return "not-found";
    const p = parcelOf(doc);
    if (p?.state === "booked") return "saved";
    if (!p || orderState(doc.get("stage")) !== "ready" || p.state === "cancelled") return "changed";
    if (owesBalance(doc)) return "balance-first";
    if (stateNow(p) === "booking") return "busy";
    // Staff agreed to this price. A price that has changed or grown old is asked for again.
    const courier = p.options.find((o) => o.id === chosen && o.rate === rate);
    if (!courier || p.quotedAt.toMillis() < Date.now() - 2 * HOUR) return "old-price";
    t.update(ref, { "parcel.state": "booking", "parcel.courier": courier, "parcel.problem": null, "parcel.lockedUntil": Timestamp.fromMillis(Date.now() + 2 * 60_000) });
    record(t, staff, `Booked ${courier.name} for ${doc.get("reference")} at ${formatRupees(courier.rate)}`, order);
    return { doc, parcel: { ...p, courier } };
  });
  if (typeof claim === "string") return claim;
  const { doc, parcel } = claim;

  const result = await attemptTo(async () => {
    let { shipment } = parcel;
    if (!shipment) {
      const uid = doc.get("customerUid") as string | null;
      const typed = doc.get("contact.email") as string | null;
      const email = typed ?? (uid ? (await users().getUser(uid).catch(() => null))?.email : null) ?? site.contact.email ?? staff.email;
      shipment = await createParcel({
        id: `${doc.get("reference")}-${parcel.attempt}`, address: doc.get("address") as Address, email, garment: garmentName(doc), value: doc.get("total") as number, size: parcel.size, ewaybill: parcel.ewaybill, cod: cashAtDoor(doc),
      });
      await ref.update({ "parcel.shipment": shipment });
    }
    return (await readTracking(shipment)) ?? (await assignCourier(shipment, chosen));
  }).catch(async (error: unknown) => {
    logFailure("Courier not booked", error);
    return { problem: "Something went wrong on our side.", unsure: true };
  });
  if ("problem" in result) {
    await ref.update({
      // After a clear no, nothing is booked and staff are free to send it another way
      "parcel.state": result.unsure ? "stuck" : "quoted", "parcel.lockedUntil": FieldValue.delete(),
      "parcel.problem": result.unsure ? `${result.problem} The courier may or may not be booked. Press the same button again: it looks first and never books twice.` : result.problem,
    });
    return "courier";
  }
  return finishBooking(order, result.done);
}

async function finishBooking(order: string, { awb, courier }: { awb: string; courier: string | null }) {
  const ref = orders().doc(order);
  const doc = await ref.get();
  const p = parcelOf(doc) as Parcel;
  await ref.update({
    "parcel.state": "booked", "parcel.awb": awb, "parcel.problem": null, "parcel.lockedUntil": FieldValue.delete(), "parcel.bookedAt": Timestamp.now(),
    ...(courier && p.courier && { "parcel.courier.name": courier }), "parcel.checkAt": Timestamp.fromMillis(Date.now() + 6 * HOUR),
  });
  return pickUp(order);
}

/** The courier is booked by now, so a problem here is shown without undoing anything. */
async function pickUp(order: string) {
  const ref = orders().doc(order);
  const { shipment } = parcelOf(await ref.get()) as Parcel;
  const result = await attemptTo(() => askForPickup(shipment as number));
  await ref.update("problem" in result ? { "parcel.pickup": null, "parcel.problem": `The courier is booked, but not asked to come yet: ${result.problem}` } : { "parcel.pickup": result.done ?? "asked", "parcel.problem": null });
  return "problem" in result ? "courier" : "saved";
}

export async function pickUpParcel(staff: Staff, { order }: ActionData<"parcel.pickup">) {
  const doc = await orders().doc(order).get();
  if (!doc.exists) return "not-found";
  if (parcelOf(doc)?.state !== "booked") return "changed";
  return pickUp(order);
}

/** Asks Shiprocket for the latest news now, instead of waiting for it. */
export async function checkParcel(_: Staff, { order }: ActionData<"parcel.check">) {
  const doc = await orders().doc(order).get();
  const p = parcelOf(doc);
  if (p?.state !== "booked" || !p.awb) return "changed";
  const news = await attemptTo(() => trackParcel(p.awb as string));
  if ("problem" in news) return "courier-quiet";
  if (news.done) await parcelNews(p.awb, news.done.status, news.done.at);
  return "saved";
}

export async function cancelParcel(staff: Staff, { order }: ActionData<"parcel.cancel">) {
  const ref = orders().doc(order);
  const doc = await ref.get();
  if (!doc.exists) return "not-found";
  const p = parcelOf(doc);
  if (p?.state === "cancelled") return "saved";
  if (p?.state !== "booked" || !p.awb || orderState(doc.get("stage")) !== "ready") return "changed";
  const result = await attemptTo(() => cancelParcelBooking(p.awb as string));
  if ("problem" in result) {
    await ref.update({ "parcel.problem": `Not cancelled: ${result.problem}` });
    return "courier";
  }
  await database().runTransaction(async (t) => {
    t.update(ref, { "parcel.state": "cancelled", "parcel.awb": FieldValue.delete(), "parcel.checkAt": FieldValue.delete(), "parcel.problem": null, "parcel.status": FieldValue.delete(), pastParcels: FieldValue.arrayUnion(p.awb) });
    record(t, staff, `Cancelled the courier for ${doc.get("reference")}`, order);
  });
  return "saved";
}

/** The shipping label, made fresh each time because it shows the customer's address. */
export async function parcelLabel(order: string) {
  if (!/^[\w-]{1,64}$/.test(order)) return null;
  const p = parcelOf(await orders().doc(order).get());
  return p?.state === "booked" && p.shipment ? labelLink(p.shipment) : null;
}

/**
 * Acts on news about a parcel. News can repeat or arrive in the wrong order, so
 * older news than we have is ignored and "delivered" is the last word.
 */
export async function parcelNews(awb: string, status: number, at: string | null) {
  const meaning = parcelStatuses[status];
  if (!meaning) return false;
  const found = await orders().where("parcel.awb", "==", awb).limit(1).get();
  const ref = found.docs[0]?.ref;
  if (!ref) return false;
  return database().runTransaction(async (t) => {
    const doc = await t.get(ref);
    const p = parcelOf(doc);
    if (p?.awb !== awb || p.state !== "booked") return false;
    if (p.status === status || (p.status && parcelStatuses[p.status]?.ended)) return false;
    if (at && p.statusAt && at < p.statusAt) return false;
    const stage = orderState(doc.get("stage"));
    const { moves } = meaning;
    const delivery = { method: "courier", courier: p.courier?.name ?? null, tracking: awb };
    const words = { courier: p.courier?.name, tracking: awb };
    const news = {
      "parcel.status": status, "parcel.statusAt": at ?? p.statusAt ?? null, updatedAt: Timestamp.now(),
      ...(meaning.ended && { "parcel.checkAt": FieldValue.delete() }),
      ...(status === 8 || status === 45 ? { "parcel.state": "cancelled", "parcel.awb": FieldValue.delete(), pastParcels: FieldValue.arrayUnion(awb) } : {}),
    };
    if (moves === "delivered" && (stage === "ready" || stage === "dispatched")) {
      t.update(ref, { ...news, ...moveTo(doc, "delivered"), delivery });
      record(t, shiprocket, `Reported ${doc.get("reference")} as delivered`, doc.id);
      queue(t, "order-delivered", aboutOrder(doc));
    } else if (moves === "sent" && stage === "ready") {
      t.update(ref, { ...news, ...moveTo(doc, "dispatched"), delivery });
      record(t, shiprocket, `Collected ${doc.get("reference")}`, doc.id);
      queue(t, "order-sent", aboutOrder(doc), words);
    } else t.update(ref, news);
    if (meaning.problem) record(t, shiprocket, `Reported a problem with ${doc.get("reference")}: ${meaning.label.toLowerCase()}`, doc.id);
    if (meaning.problem) queue(t, "staff-parcel", aboutOrder(doc), { ...words, problem: meaning.label.toLowerCase() });
    return true;
  });
}

/** Asks about parcels on their way, because Shiprocket sends each piece of news only once. Run by the scheduled job. */
export async function checkParcels() {
  if (!courierService()) return 0;
  const found = await orders().where("parcel.checkAt", "<=", Timestamp.now()).orderBy("parcel.checkAt").limit(20).get();
  let changed = 0;
  for (const doc of found.docs) {
    const p = parcelOf(doc) as Parcel;
    try {
      const news = p.awb ? await trackParcel(p.awb) : null;
      if (news && p.awb && (await parcelNews(p.awb, news.status, news.at))) changed += 1;
      const old = (p.bookedAt?.toMillis() ?? 0) < Date.now() - 60 * 24 * HOUR;
      const latest = parcelOf(await doc.ref.get());
      if (latest?.checkAt) await doc.ref.update({ "parcel.checkAt": old ? FieldValue.delete() : Timestamp.fromMillis(Date.now() + 6 * HOUR) });
    } catch (error) {
      logFailure("Parcel not checked", error);
      await doc.ref.update({ "parcel.checkAt": Timestamp.fromMillis(Date.now() + HOUR) });
    }
  }
  return changed;
}
