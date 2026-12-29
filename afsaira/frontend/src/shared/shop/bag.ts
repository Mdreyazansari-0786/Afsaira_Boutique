// Made by `npm run share` in the backend. Change it there: src/shared/shop/bag.ts
import { addressShape } from "@/shared/orders/schema";
import type { Settings } from "@/shared/settings";
import { z } from "@/shared/zod";
import { MOST_OF_ONE, piecesLeft, priceNow, variantKey, type Product } from "./product";

/** The bag: what is in it and what it costs. The browser uses this to show a total, the server to charge one. */

const id = z.string().regex(/^[\w-]{1,64}$/);
export const lineShape = z.strictObject({
  product: id, size: z.string().min(1).max(20), colour: z.string().max(40).nullable(), quantity: z.number().int().min(1).max(MOST_OF_ONE),
});
export type Line = z.infer<typeof lineShape>;
export const MOST_LINES = 20;
export const linesShape = z.array(lineShape).min(1, "Your bag is empty.").max(MOST_LINES, `One order can hold ${MOST_LINES} different pieces.`)
  .refine((lines) => new Set(lines.map(lineKey)).size === lines.length, "A piece is in the bag twice.");
export const lineKey = (line: Pick<Line, "product" | "size" | "colour">) => `${line.product}|${variantKey(line.size, line.colour)}`;

export const paymentWays = {
  online: { label: "Pay online", text: "UPI, card, net banking or wallet, in Razorpay’s own window." },
  cod: { label: "Cash on delivery", text: "Pay the courier when your parcel arrives." },
} as const;

export const checkoutShape = z.strictObject({
  /** Made in the browser. Sent twice, it still makes one order. */
  id: z.uuid(),
  lines: linesShape,
  /** The total on the customer's screen, so that nobody orders at a price they did not see. */
  seen: z.number().int().min(1).max(10_000_000),
  payBy: z.enum(["online", "cod"], "Choose how you would like to pay."),
  address: addressShape,
  note: z.string().trim().max(500, "Use at most 500 characters."),
  updates: z.boolean(),
  agreed: z.literal(true, "Please confirm that you agree."),
});
export type CheckoutOrder = z.output<typeof checkoutShape>;

/** What the shop allows now. Worked out on the server. */
export type Terms = Pick<Settings["shop"], "deliveryFee" | "freeFrom" | "codMost" | "everywhere"> & {
  open: boolean; online: boolean; cod: boolean; test: boolean; areas: Settings["areas"]["areas"];
};

export type Trouble = "gone" | "sold-out" | "fewer-left";
export type Priced = Line & { item: Product | null; price: number; amount: number; left: number; trouble: Trouble | null };

export function priceLines(lines: Line[], products: Map<string, Product>): Priced[] {
  return lines.map((line) => {
    const item = products.get(line.product) ?? null;
    const price = item && !item.sample ? priceNow(item) : null;
    const offered = item && Object.hasOwn(item.stock, variantKey(line.size, line.colour));
    if (!item || price === null || !offered) return { ...line, item, price: 0, amount: 0, left: 0, trouble: "gone" };
    const left = piecesLeft(item, line.size, line.colour);
    return { ...line, item, price, amount: price * line.quantity, left, trouble: left === 0 ? "sold-out" : left < line.quantity ? "fewer-left" : null };
  });
}

export function totals(lines: Priced[], terms: Pick<Terms, "deliveryFee" | "freeFrom">) {
  const good = lines.filter((line) => line.trouble !== "gone" && line.trouble !== "sold-out");
  const subtotal = good.reduce((sum, line) => sum + line.amount, 0);
  const delivery = !subtotal || (terms.freeFrom !== null && subtotal >= terms.freeFrom) ? 0 : terms.deliveryFee;
  return { subtotal, delivery, total: subtotal + delivery, pieces: good.reduce((sum, line) => sum + line.quantity, 0) };
}
export const codAllowed = (terms: Pick<Terms, "cod" | "codMost">, total: number) => terms.cod && (terms.codMost === null || total <= terms.codMost);
