import "server-only";
import { FieldPath, FieldValue, Timestamp, type DocumentSnapshot, type Transaction } from "firebase-admin/firestore";
import { privacy, terms as termsOfSale } from "@/content/policies";
import { areaOf } from "@/lib/settings";
import { codAllowed, priceLines, totals, type CheckoutOrder, type Terms } from "@/lib/shop/bag";
import { variantKey, type Product } from "@/lib/shop/product";
import { orderState } from "@/lib/orders/stages";
import { record, theCustomer } from "./activity";
import { newReference } from "./enquiries";
import { tellOrdered } from "./messages/orders";
import { formatRupees, garmentName, moveTo, orderProgress, dueNow, parcelFor, when, type Delivery } from "./orders";
import { lookAt } from "./payments";
import { withinLimits } from "./rate-limit";
import { moneyFor } from "./receipts";
import { logFailure } from "./request";
import { accountsAreOpen, database, razorpayMode } from "./services";
import type { Customer } from "./session";
import { readProduct } from "./showcase";
import { readSettings } from "./site-settings";
import type { Address } from "@/lib/orders/schema";

/**
 * Orders for finished pieces. They live beside the orders for stitched outfits
 * and share their payments, refunds, parcels and messages. `kind: "shop"` tells
 * them apart. Stock goes down in the same step that makes the order, so the last
 * piece cannot be sold twice, and comes back when an order is cancelled.
 */
const orders = () => database().collection("orders");
const products = () => database().collection("products");
const MINUTE = 60_000;
/** How long unpaid pieces are kept for somebody who is paying. */
const HOLD = 40 * MINUTE;

export async function shopTerms(): Promise<Terms> {
  const [shop, { areas }] = await Promise.all([readSettings("shop"), readSettings("areas")]);
  const online = razorpayMode() !== "off";
  return {
    open: shop.open && accountsAreOpen() && (online || shop.cod), online, cod: shop.cod, codMost: shop.codMost, test: razorpayMode() === "test",
    deliveryFee: shop.deliveryFee, freeFrom: shop.freeFrom, everywhere: shop.everywhere, areas,
  };
}

/** The pieces as they are now, for a bag or a wishlist kept in the browser. */
export async function lookUp(ids: string[]): Promise<Product[]> {
  if (!ids.length) return [];
  const docs = await database().getAll(...ids.map((id) => products().doc(id)));
  return docs.flatMap((doc) => {
    const product = doc.exists && doc.get("published") === true ? readProduct(doc) : null;
    return product ? [product] : [];
  });
}

type Placed = { state: "placed"; order: string } | { state: "closed" | "changed" | "sold-out" | "unverified" | "no-delivery" | "no-cod" | "no-online" | "too-many" };

export async function placeOrder(customer: Customer, wanted: CheckoutOrder): Promise<Placed> {
  const { id, lines, payBy, address } = wanted;
  const ref = orders().doc(id);
  const mine = (doc: DocumentSnapshot): Placed => (doc.get("customerUid") === customer.uid ? { state: "placed", order: id } : { state: "changed" });
  const earlier = await ref.get();
  if (earlier.exists) return mine(earlier);

  const terms = await shopTerms();
  if (!terms.open) return { state: "closed" };
  if (payBy === "online" && !terms.online) return { state: "no-online" };
  // Nothing is paid beforehand, so at least the email address has to be real
  if (payBy === "cod" && !customer.emailVerified) return { state: "unverified" };
  if (!terms.everywhere && !areaOf(terms.areas, address.pincode)) return { state: "no-delivery" };
  if (!(await withinLimits("shop-order", customer.uid, 8, 400))) return { state: "too-many" };

  const reference = newReference();
  return database().runTransaction(async (t): Promise<Placed> => {
    const [saved, ...docs] = await t.getAll(ref, ...[...new Set(lines.map((line) => line.product))].map((product) => products().doc(product)));
    if (saved?.exists) return mine(saved);
    const found = new Map(docs.flatMap((doc) => {
      const product = doc.exists && doc.get("published") === true ? readProduct(doc) : null;
      return product ? [[doc.id, product] as const] : [];
    }));
    const priced = priceLines(lines, found);
    if (priced.some((line) => line.trouble)) return { state: priced.some((line) => line.trouble === "gone") ? "changed" : "sold-out" };
    const { subtotal, delivery, total, pieces } = totals(priced, terms);
    if (total !== wanted.seen) return { state: "changed" };
    if (payBy === "cod" && !codAllowed(terms, total)) return { state: "no-cod" };

    for (const line of priced) t.update(products().doc(line.product), new FieldPath("stock", variantKey(line.size, line.colour)), FieldValue.increment(-line.quantity));
    const now = Timestamp.now();
    const items = priced.map((line) => {
      const item = line.item as Product;
      const colour = item.colours.find((c) => c.id === line.colour)?.name ?? null;
      const picture = item.pictures.find((p) => p.colour === line.colour) ?? item.pictures[0];
      return {
        product: line.product, slug: item.slug, name: item.name, picture: { src: picture.src, width: picture.width, height: picture.height }, size: line.size, colour: line.colour, colourName: colour,
        quantity: line.quantity, price: line.price, amount: line.amount, label: `${line.quantity} × ${item.name}, ${[line.size, colour].filter(Boolean).join(", ")}`,
      };
    });
    const first = items[0] as (typeof items)[number];
    const stage = payBy === "online" ? "awaiting-advance" : "confirmed";
    const order = {
      kind: "shop", reference, customerUid: customer.uid, contact: { name: customer.name || address.name, phone: address.phone, email: customer.email },
      /** `other` is what messages and lists call it. */
      garment: { type: (priced[0]?.item as Product).garment, other: pieces === 1 ? first.name : `${pieces} pieces` },
      items: delivery ? [...items, { label: "Delivery", amount: delivery }] : items, pieces, subtotal, delivery: null, deliveryFee: delivery, total,
      /** The whole price is due before an online order counts. */
      advance: payBy === "online" ? total : 0, paid: 0, payBy, address, note: wanted.note || null, whatsapp: wanted.updates,
      agreed: { terms: termsOfSale.effectiveFrom ?? "draft", privacy: privacy.effectiveFrom ?? "draft", at: now },
      expectedBy: null, stage, history: [{ stage, at: now }], createdAt: now, updatedAt: now,
      ...(payBy === "online" && { holdUntil: Timestamp.fromMillis(now.toMillis() + HOLD) }),
      // The courier collects the money, so nothing has to be paid before it leaves
      ...(payBy === "cod" && { balanceReleased: { reason: "Cash on delivery", by: "The shop", at: now } }),
    };
    t.create(ref, order);
    t.set(database().collection("customers").doc(customer.uid), { address, updatedAt: now }, { merge: true });
    record(t, theCustomer, `Ordered ${order.garment.other} for ${formatRupees(total)}, ${reference}${payBy === "cod" ? ", cash on delivery" : ""}`, id);
    if (payBy === "cod") tellOrdered(t, { id, reference, garment: order.garment.other, uid: customer.uid, email: customer.email, whatsapp: wanted.updates }, { amount: formatRupees(total), cod: true });
    return { state: "placed", order: id };
  });
}

type Sold = { product?: string; size: string; colour: string | null; quantity: number };
/** Reads first, then gives back a step that puts the pieces on the shelf again. Both belong to the same transaction. */
export async function putBack(t: Transaction, order: DocumentSnapshot) {
  if (order.get("kind") !== "shop" || order.get("restockedAt")) return () => {};
  const sold = (order.get("items") as Sold[]).filter((item) => item.product);
  const refs = [...new Set(sold.map((item) => item.product as string))].map((id) => products().doc(id));
  const docs = refs.length ? await t.getAll(...refs) : [];
  return () => {
    for (const { product, size, colour, quantity } of sold) {
      const doc = docs.find((d) => d.id === product);
      const path = new FieldPath("stock", variantKey(size, colour));
      // The piece may have been deleted, or no longer come in this size
      if (doc?.exists && typeof doc.get(path) === "number") t.update(doc.ref, path, FieldValue.increment(quantity));
    }
    t.update(order.ref, { restockedAt: Timestamp.now(), holdUntil: FieldValue.delete() });
  };
}

/** Lets an unpaid order go. Razorpay is asked first, so that money on its way is never missed. */
async function letGo(id: string, why: string, uid?: string): Promise<"saved" | "not-found" | "changed" | "paying"> {
  const ref = orders().doc(id);
  const seen = await ref.get();
  if (!seen.exists || seen.get("kind") !== "shop" || (uid && seen.get("customerUid") !== uid)) return "not-found";
  if (seen.get("stage") === "cancelled") return "saved";
  const checkout = seen.get("checkout.id") as string | undefined;
  if (checkout) {
    const state = await lookAt(checkout);
    if (state === "received") return "changed";
    if (state === "checking") return "paying";
  }
  return database().runTransaction(async (t) => {
    const doc = await t.get(ref);
    if (doc.get("stage") !== "awaiting-advance" || (doc.get("paid") as number) > 0) return "changed";
    const back = await putBack(t, doc);
    t.update(ref, { ...moveTo(doc, "cancelled"), cancelled: { reason: why, at: Timestamp.now(), by: uid ? "Customer" : "The shop" } });
    back();
    record(t, uid ? theCustomer : { uid: null, name: "The shop" }, `Cancelled ${doc.get("reference")}: ${why}`, id);
    return "saved";
  });
}
export const cancelUnpaid = (customer: Customer, id: string) => letGo(id, "The customer changed their mind before paying", customer.uid);

/** Frees pieces that somebody left at the payment step. Run by the scheduled job and after new orders. */
export async function freeUnpaid(limit = 20) {
  const found = await orders().where("holdUntil", "<=", Timestamp.now()).orderBy("holdUntil").limit(limit).get();
  let freed = 0;
  for (const doc of found.docs) {
    try {
      const result = await letGo(doc.id, "Not paid in time");
      if (result === "saved") freed += 1;
      // The bank is still busy, or it was paid after all: look again later, or never
      await doc.ref.update({ holdUntil: result === "paying" ? Timestamp.fromMillis(Date.now() + 15 * MINUTE) : FieldValue.delete() });
    } catch (error) {
      logFailure("Unpaid order not freed", error);
    }
  }
  return freed;
}

type Item = { label: string; amount: number; product?: string; slug?: string; name?: string; picture?: { src: string; width: number; height: number }; size?: string; colourName?: string | null; quantity?: number; price?: number };
export const readItems = (doc: DocumentSnapshot) => ((doc.get("items") as Item[] | undefined) ?? []).filter((item): item is Required<Item> => Boolean(item.product));

const summary = (doc: DocumentSnapshot) => ({
  id: doc.id, reference: doc.get("reference") as string, name: garmentName(doc), items: readItems(doc), total: doc.get("total") as number,
  paid: (doc.get("paid") as number | undefined) ?? 0, payBy: doc.get("payBy") as "online" | "cod", placedAt: when(doc.get("createdAt")), ...orderProgress(doc),
});

export async function listShopOrders(uid: string) {
  const found = await orders().where("customerUid", "==", uid).limit(200).get();
  return found.docs.filter((doc) => doc.get("kind") === "shop").map(summary).sort((a, b) => (b.placedAt ?? "").localeCompare(a.placedAt ?? ""));
}
export type ShopOrderSummary = Awaited<ReturnType<typeof listShopOrders>>[number];

export async function getShopOrder(uid: string, id: string) {
  if (!/^[\w-]{1,64}$/.test(id)) return null;
  const doc = await orders().doc(id).get();
  if (!doc.exists || doc.get("kind") !== "shop" || doc.get("customerUid") !== uid) return null;
  return {
    ...summary(doc),
    subtotal: doc.get("subtotal") as number, deliveryFee: doc.get("deliveryFee") as number, address: doc.get("address") as Address, note: (doc.get("note") as string | null) ?? null,
    delivery: (doc.get("delivery") as Delivery | null) ?? null, due: orderState(doc.get("stage")) === "awaiting-advance" ? dueNow(doc) : null, payments: await moneyFor(id), checking: doc.get("checkout.waiting") === true,
    parcel: parcelFor(doc), whatsapp: doc.get("whatsapp") === true, heldUntil: when(doc.get("holdUntil")),
  };
}
export type ShopOrderView = NonNullable<Awaited<ReturnType<typeof getShopOrder>>>;
