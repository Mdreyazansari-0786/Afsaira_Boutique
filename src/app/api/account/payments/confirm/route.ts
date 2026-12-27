import { z } from "@/lib/zod";
import { logFailure, readCustomerRequest, reply } from "@/lib/server/request";
import { lookAt, openCheckout, ownsCheckout, settle } from "@/lib/server/payments";
import { withinLimits } from "@/lib/server/rate-limit";
import { isRealAnswer, readPayment } from "@/lib/server/razorpay";
import { paymentsMode } from "@/lib/server/services";

const code = z.string().regex(/^\w{1,60}$/);
const shape = z.union([
  /** What Razorpay gave the customer's browser. */
  z.strictObject({ checkout: code, payment: code, signature: z.string().regex(/^[0-9a-f]{64}$/) }),
  /** The window was closed, or the connection broke: ask Razorpay what happened. */
  z.strictObject({ order: z.string().regex(/^[\w-]{1,64}$/) }),
]);

export async function POST(request: Request) {
  const read = await readCustomerRequest(request, shape);
  if ("refused" in read) return read.refused;
  if (paymentsMode() === "off") return reply(503, { code: "closed" });
  const { customer, data } = read;
  try {
    if (!(await withinLimits("pay-check", customer.uid, 60, 900))) return reply(429, { code: "too-many" });
    if ("order" in data) {
      const checkout = await openCheckout(customer, data.order);
      return reply(200, { ok: true, state: checkout ? await lookAt(checkout) : "none" });
    }
    if (!isRealAnswer(data.checkout, data.payment, data.signature) || !(await ownsCheckout(customer, data.checkout))) return reply(400, { code: "not-ours" });
    // The signature proves that the answer is real. Whether the money has arrived, only Razorpay can say.
    const state = await settle(await readPayment(data.payment));
    return reply(200, { ok: true, state: state === "open" ? await lookAt(data.checkout) : state });
  } catch (error) {
    logFailure("Payment not confirmed", error);
    return reply(502, { code: "failed" });
  }
}
