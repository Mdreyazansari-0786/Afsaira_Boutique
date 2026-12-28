import { after } from "next/server";
import { checkoutShape } from "@/lib/shop/bag";
import { logFailure, readCustomerRequest, reply } from "@/lib/server/request";
import { freeUnpaid, placeOrder } from "@/lib/server/shop";

export const maxDuration = 30;

/** Makes an order at the prices of this moment. No money moves here. */
export async function POST(request: Request) {
  const read = await readCustomerRequest(request, checkoutShape);
  if ("refused" in read) return read.refused;
  try {
    const result = await placeOrder(read.customer, read.data);
    after(() => freeUnpaid(3).then(() => {}, (error: unknown) => logFailure("Unpaid orders not freed", error)));
    if (result.state === "placed") return reply(201, { ok: true, order: result.order });
    return reply(result.state === "closed" ? 503 : result.state === "too-many" ? 429 : 409, { code: result.state });
  } catch (error) {
    logFailure("Order not saved", error);
    return reply(502, { code: "failed" });
  }
}
