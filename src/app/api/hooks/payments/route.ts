import { lookAt, settle } from "@/lib/server/payments";
import { isRealWebhook, readPayment, type RazorpayPayment, type RazorpayRefund } from "@/lib/server/razorpay";
import { hearOfRefund } from "@/lib/server/refunds";
import { logFailure, readRaw, reply } from "@/lib/server/request";
import { razorpayMode } from "@/lib/server/services";
import { eventLog } from "@/lib/server/webhook-log";

type News = { event?: string; payload?: { payment?: { entity?: RazorpayPayment }; refund?: { entity?: RazorpayRefund } } };

/**
 * Razorpay tells us here about payments and refunds, also when the customer's
 * browser was closed. Any answer but 200 makes Razorpay send it again later.
 *
 * Hearing the same news twice changes nothing: an event that was dealt with is
 * recognised by its number, and each payment and refund has one record of its own.
 */
export async function POST(request: Request) {
  if (razorpayMode() === "off") return reply(404, { code: "not-found" });
  const raw = await readRaw(request);
  if (raw === null || !isRealWebhook(raw, request.headers.get("x-razorpay-signature"))) return reply(401, { code: "refused" });
  try {
    const log = eventLog(request.headers.get("x-razorpay-event-id"), raw);
    if (await log.isDone()) return reply(200, { ok: true, repeated: true });
    const { event = "", payload } = JSON.parse(raw) as News;
    const payment = payload?.payment?.entity;
    const refund = payload?.refund?.entity;
    // News can be late or out of order, so the latest facts are asked for instead of trusting the copy in the message
    if (refund && /^refund\.(created|processed|failed)$/.test(event)) await hearOfRefund(refund.id);
    else if (payment && /^(payment\.(authorized|captured)|order\.paid)$/.test(event)) await settle(await readPayment(payment.id));
    else if (payment?.order_id && event === "payment.failed") await lookAt(payment.order_id);
    await log.done(event.slice(0, 60));
    return reply(200, { ok: true });
  } catch (error) {
    logFailure("Payment news not handled", error);
    return reply(500, { code: "failed" });
  }
}
