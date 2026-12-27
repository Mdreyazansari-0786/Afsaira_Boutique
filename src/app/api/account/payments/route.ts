import { z } from "@/lib/zod";
import { logFailure, readCustomerRequest, reply } from "@/lib/server/request";
import { withinLimits } from "@/lib/server/rate-limit";
import { startPayment } from "@/lib/server/payments";
import { paymentsMode } from "@/lib/server/services";

const shape = z.strictObject({ order: z.string().regex(/^[\w-]{1,64}$/), amount: z.number().int().positive() });

/** Gets a payment ready. No money moves here: that happens between the customer and Razorpay. */
export async function POST(request: Request) {
  const read = await readCustomerRequest(request, shape);
  if ("refused" in read) return read.refused;
  if (paymentsMode() === "off") return reply(503, { code: "closed" });
  try {
    if (!(await withinLimits("pay", read.customer.uid, 20, 300))) return reply(429, { code: "too-many" });
    const { state, ...rest } = await startPayment(read.customer, read.data.order, read.data.amount);
    if (state === "not-found") return reply(404, { code: state });
    if (state === "changed" || state === "nothing-due") return reply(409, { code: state });
    return reply(200, { ok: true, state, ...rest });
  } catch (error) {
    logFailure("Payment not started", error);
    return reply(502, { code: "failed" });
  }
}
