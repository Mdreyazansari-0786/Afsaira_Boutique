import { createHmac } from "node:crypto";
import { Router } from "express";
import { refuse } from "../http/checks";
import { reply } from "../http/reply";
import { route } from "../http/route";
import { delivered, receive } from "../services/messages/inbox";
import { parcelNews } from "../services/parcels";
import { lookAt, settle } from "../services/payments";
import { isRealWebhook, readPayment, type RazorpayPayment, type RazorpayRefund } from "../services/razorpay";
import { hearOfRefund } from "../services/refunds";
import { readRaw, sameSecret } from "../services/request";
import { runSchedule } from "../services/schedule";
import { channels, courierService, env, firebaseIsSetUp, razorpayMode } from "../services/services";
import { eventLog } from "../services/webhook-log";

/** Other services tell us their news here. Each one proves who it is; none of them comes from a browser. */
export const hooks = Router();

type News = { event?: string; payload?: { payment?: { entity?: RazorpayPayment }; refund?: { entity?: RazorpayRefund } } };

/**
 * Razorpay tells us here about payments and refunds, also when the customer's
 * browser was closed. Any answer but 200 makes Razorpay send it again later.
 *
 * Hearing the same news twice changes nothing: an event that was dealt with is
 * recognised by its number, and each payment and refund has one record of its own.
 */
hooks.post("/payments", route(async ({ request }) => {
  if (razorpayMode() === "off") refuse(404, "not-found");
  const raw = await readRaw(request);
  if (raw === null || !isRealWebhook(raw, request.headers.get("x-razorpay-signature"))) return refuse(401, "refused");
  const log = eventLog(request.headers.get("x-razorpay-event-id"), raw);
  if (await log.isDone()) return reply(200, { repeated: true });
  const { event = "", payload } = JSON.parse(raw) as News;
  const payment = payload?.payment?.entity;
  const refund = payload?.refund?.entity;
  // News can be late or out of order, so the latest facts are asked for instead of trusting the copy in the message
  if (refund && /^refund\.(created|processed|failed)$/.test(event)) await hearOfRefund(refund.id);
  else if (payment && /^(payment\.(authorized|captured)|order\.paid)$/.test(event)) await settle(await readPayment(payment.id));
  else if (payment?.order_id && event === "payment.failed") await lookAt(payment.order_id);
  await log.done(event.slice(0, 60));
  return reply(200, {});
}));

/** Meta calls this once, when the webhook is saved, to check that it is ours. */
hooks.get("/whatsapp", route(({ query }) => {
  if (query.get("hub.mode") !== "subscribe" || !sameSecret(query.get("hub.verify_token"), channels().whatsapp?.verify)) refuse(403, "refused");
  return new Response(query.get("hub.challenge") ?? "", { headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" } });
}));
hooks.post("/whatsapp", route(async ({ request }) => {
  const way = channels().whatsapp;
  const raw = await readRaw(request, 1_000_000);
  if (!way || raw === null) return refuse(401, "refused");
  const expected = `sha256=${createHmac("sha256", way.appSecret).update(raw).digest("hex")}`;
  if (!sameSecret(request.headers.get("x-hub-signature-256"), expected)) refuse(401, "refused");
  type Value = { messages?: Parameters<typeof receive>[0][]; statuses?: Parameters<typeof delivered>[0][]; metadata?: { phone_number_id?: string } };
  const { entry = [] } = JSON.parse(raw) as { entry?: { changes?: { value?: Value }[] }[] };
  for (const { value } of entry.flatMap((one) => one.changes ?? [])) {
    if (value?.metadata?.phone_number_id !== way.phoneId) continue;
    for (const message of value.messages ?? []) await receive(message);
    for (const news of value.statuses ?? []) await delivered(news);
  }
  return reply(200, {});
}));

/** Shiprocket tells us here how a parcel is doing. It does not accept an address with its own name in it. */
hooks.post("/parcels", route(async ({ request }) => {
  if (!sameSecret(request.headers.get("x-api-key"), courierService()?.webhookKey)) refuse(401, "refused");
  const raw = await readRaw(request);
  if (raw === null) return refuse(413, "too-large");
  const { awb, shipment_status_id: status, scans } = JSON.parse(raw) as { awb?: string | number; shipment_status_id?: number | string; scans?: { date?: string }[] | null };
  const at = (Array.isArray(scans) ? scans : []).map((scan) => String(scan?.date ?? "")).sort().at(-1) || null;
  // An unknown parcel is fine: saving the webhook in Shiprocket sends a made-up one
  if (awb && Number.isInteger(Number(status))) await parcelNews(String(awb).slice(0, 60), Number(status), at);
  return reply(200, {});
}));

/** The scheduled job, for a host that lets this server sleep. Header: "Authorization: Bearer <CRON_SECRET>". */
export const cron = Router();
cron.get("/", route(async ({ request }) => {
  if (!sameSecret(request.headers.get("authorization")?.replace(/^Bearer /, ""), env("CRON_SECRET"))) refuse(401, "refused");
  if (!firebaseIsSetUp()) refuse(503, "closed");
  const result = await runSchedule();
  return reply(result.ok ? 200 : 500, result);
}));
