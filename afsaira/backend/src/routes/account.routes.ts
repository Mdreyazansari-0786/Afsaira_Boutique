import { Router } from "express";
import { answerShape, lookupShape, replyShape } from "@/shared/orders/schema";
import { z } from "@/shared/zod";
import { check, limit, outcome, readBody, refuse, requireCustomer } from "../http/checks";
import { reply } from "../http/reply";
import { route } from "../http/route";
import { answerQuestion, answerQuotation, claimEnquiry, getEnquiry, listEnquiries, pictureLink, setWhatsApp } from "../services/orders";
import { lookAt, openCheckout, ownsCheckout, settle, startPayment } from "../services/payments";
import { isRealAnswer, readPayment } from "../services/razorpay";
import { getReceipt } from "../services/receipts";
import { channels, paymentsMode } from "../services/services";

/** What a signed-in customer finds and does in their account. */

const id = z.string().regex(/^[\w-]{1,64}$/);

export const account = Router();
account.use(requireCustomer);

account.get("/enquiries", route(async ({ customer }) => reply(200, { enquiries: await listEnquiries(customer.uid) })));
account.get("/enquiries/:id", route(async ({ customer, params }) => reply(200, { enquiry: (await getEnquiry(customer.uid, params.id ?? "")) ?? refuse(404, "not-found") })));
account.get("/receipts/:order/:payment", route(async ({ customer, params }) => reply(200, { receipt: (await getReceipt(params.order ?? "", params.payment ?? "", customer)) ?? refuse(404, "not-found") })));

/** Shows customers their own pictures, through a link that soon stops working. */
account.get("/pictures/:enquiry/:index", route(async ({ customer, params }) => {
  const link = await pictureLink(customer.uid, params.enquiry ?? "", Number(params.index));
  return link ? new Response(null, { status: 302, headers: { Location: link, "Cache-Control": "private, max-age=60" } }) : refuse(404, "not-found");
}));

account.post("/quotation", route(async ({ request, customer }) => {
  const result = await answerQuotation(customer, await readBody(request, answerShape));
  return result === "unverified" ? refuse(403, result) : outcome(result);
}));
/** The customer's answer to a question from AFSAIRA. */
account.post("/answer", route(async ({ request, customer }) => outcome(await answerQuestion(customer, await readBody(request, replyShape)))));
account.post("/claim", route(async ({ request, customer }) => {
  const { reference, phone } = await readBody(request, lookupShape);
  await limit("claim", 10, 300, customer.uid);
  // One answer for every miss, so nobody learns which references exist
  return reply(200, { id: (await claimEnquiry(customer.uid, reference, phone)) ?? refuse(404, "not-found") });
}));

const whatsAppShape = z.strictObject({ enquiry: id, on: z.boolean() });
account.post("/whatsapp", route(async ({ request, customer }) => {
  const choice = await readBody(request, whatsAppShape);
  // Turning them off always works, also while messages are switched off
  if (choice.on && !channels().whatsapp) refuse(503, "closed");
  return outcome((await setWhatsApp(choice.enquiry, choice.on, (enquiry) => enquiry.get("customerUid") === customer.uid)) ? "saved" : "not-found");
}));

/** Online payment. No money moves here: that happens between the customer and Razorpay. */
export const payments = Router();
payments.use(requireCustomer, (_request, _response, next) => {
  if (paymentsMode() === "off") refuse(503, "closed", { message: "Online payment is not set up yet." });
  next();
});

const payShape = z.strictObject({ order: id, amount: z.number().int().positive() });
payments.post("/", route(async ({ request, customer }) => {
  const { order, amount } = await readBody(request, payShape);
  await limit("pay", 20, 300, customer.uid);
  const { state, ...rest } = await startPayment(customer, order, amount);
  if (state === "not-found") return refuse(404, state);
  if (state === "changed" || state === "nothing-due") return refuse(409, state);
  return reply(200, { state, ...rest });
}));

const code = z.string().regex(/^\w{1,60}$/);
const confirmShape = z.union([
  /** What Razorpay gave the customer's browser. */
  z.strictObject({ checkout: code, payment: code, signature: z.string().regex(/^[0-9a-f]{64}$/) }),
  /** The window was closed, or the connection broke: ask Razorpay what happened. */
  z.strictObject({ order: id }),
]);
payments.post("/confirm", route(async ({ request, customer }) => {
  const data = check(confirmShape, await readBody(request, z.unknown()));
  await limit("pay-check", 60, 900, customer.uid);
  if ("order" in data) {
    const checkout = await openCheckout(customer, data.order);
    return reply(200, { state: checkout ? await lookAt(checkout) : "none" });
  }
  if (!isRealAnswer(data.checkout, data.payment, data.signature) || !(await ownsCheckout(customer, data.checkout))) return refuse(400, "not-ours");
  // The signature proves that the answer is real. Whether the money has arrived, only Razorpay can say.
  const state = await settle(await readPayment(data.payment));
  return reply(200, { state: state === "open" ? await lookAt(data.checkout) : state });
}));
