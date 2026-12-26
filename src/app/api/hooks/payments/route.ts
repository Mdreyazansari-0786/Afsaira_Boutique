import { recordRefund, settle } from "@/lib/server/payments";
import { isRealWebhook, readPayment, type RazorpayPayment, type RazorpayRefund } from "@/lib/server/razorpay";
import { logFailure, readRaw, reply } from "@/lib/server/request";
import { razorpayMode } from "@/lib/server/services";

/**
 * Razorpay tells us here about payments and refunds, also when the customer's
 * browser was closed. Any answer but 200 makes Razorpay send it again later.
 */
export async function POST(request: Request) {
  if (razorpayMode() === "off") return reply(404, { code: "not-found" });
  const raw = await readRaw(request);
  if (raw === null || !isRealWebhook(raw, request.headers.get("x-razorpay-signature"))) return reply(401, { code: "refused" });
  try {
    const { event, payload } = JSON.parse(raw) as { event?: string; payload?: { payment?: { entity?: RazorpayPayment }; refund?: { entity?: RazorpayRefund } } };
    const payment = payload?.payment?.entity;
    const refund = payload?.refund?.entity;
    // News can be late or out of order, so the latest facts are asked for instead of trusting the copy in the message
    if (event === "refund.processed" && refund) await recordRefund(refund, await readPayment(refund.payment_id));
    else if (payment && (event === "payment.captured" || event === "payment.authorized" || event === "order.paid")) await settle(await readPayment(payment.id));
    return reply(200, { ok: true });
  } catch (error) {
    logFailure("Payment news not handled", error);
    return reply(500, { code: "failed" });
  }
}
