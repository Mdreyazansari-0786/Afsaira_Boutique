import { z } from "@/lib/zod";
import { logFailure, readCustomerRequest, reply } from "@/lib/server/request";
import { cancelUnpaid } from "@/lib/server/shop";

/** Lets a customer drop an order that they have not paid for. Paid orders are cancelled by staff, because money has to go back. */
export async function DELETE(request: Request) {
  const read = await readCustomerRequest(request, z.strictObject({ order: z.string().regex(/^[\w-]{1,64}$/) }));
  if ("refused" in read) return read.refused;
  try {
    const result = await cancelUnpaid(read.customer, read.data.order);
    return result === "saved" ? reply(200, { ok: true }) : reply(result === "not-found" ? 404 : 409, { code: result });
  } catch (error) {
    logFailure("Order not cancelled", error);
    return reply(502, { code: "failed" });
  }
}
