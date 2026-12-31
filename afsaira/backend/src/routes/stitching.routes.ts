import { Router } from "express";
import { questionShape, readBooking, visitAnswer } from "@/shared/booking/schema";
import { isVisitType } from "@/shared/booking/slots";
import { pictureLimits } from "@/shared/enquiry/options";
import { UUID } from "@/shared/enquiry/schema";
import { lookupShape } from "@/shared/orders/schema";
import { z } from "@/shared/zod";
import { check, limit, limitLooks, outcome, readBody, refuse, requireCustomer } from "../http/checks";
import { after } from "../http/context";
import { reply } from "../http/reply";
import { route } from "../http/route";
import { answerVisit, freeTimes, listAppointments } from "../services/bookings";
import { saveBooking } from "../services/enquiries";
import { clearSomeExpired } from "../services/expired";
import { trackOrder } from "../services/orders";
import { isPicture } from "../services/pictures";
import { saveQuestion } from "../services/questions";
import { readForm, readJson, visitor } from "../services/request";
import { accountsAreOpen, bookingIsOpen } from "../services/services";
import { getCustomer } from "../services/session";
import { givePermit, permitId, spendPermit } from "../services/upload-permit";
import { clearOldUploads, keepUpload, removeUpload } from "../services/uploads";

/** Custom stitching: a store visit or a home appointment. Separate from the shop, and never a confirmed time by itself. */
export const stitching = Router();
stitching.use((_request, _response, next) => {
  if (!bookingIsOpen()) refuse(503, "closed");
  next();
});

/** The days and times that are free now. */
stitching.get("/slots", route(async ({ query }) => {
  const type = query.get("type");
  if (!isVisitType(type)) return refuse(400, "unreadable");
  limitLooks("slots", 200);
  return reply(200, { days: await freeTimes(type) });
}));

const bookingShape = z.strictObject({
  id: z.string().regex(UUID),
  /** A hidden field that people never see. Automated senders fill it in. */
  company: z.literal(""),
  answers: z.unknown(),
});

/** Receives a request. A reference is returned only once the database has confirmed that it is saved. */
stitching.post("/bookings", route(async ({ request }) => {
  const body = bookingShape.safeParse(await readJson(request, 20_000));
  if (!body.success) return refuse(400, "unreadable");
  const result = readBooking(body.data.answers);
  if (!result.ok) return refuse(422, "invalid", { errors: result.errors });
  // Someone who is signed in finds the booking in their account
  const customer = accountsAreOpen() ? await getCustomer() : null;
  const saved = await saveBooking(body.data.id, result, visitor(), customer?.uid ?? null, permitId());
  after(clearSomeExpired);
  if (saved.status === "too-many") return refuse(429, "too-many");
  if (saved.status === "slot-taken") return refuse(409, "slot-taken", { message: "This time was just taken. Choose another one." });
  if (saved.status === "outside-area") return refuse(422, "invalid", { errors: { pincode: "We do not make home visits to this PIN code yet. You are welcome at the store." } });
  if (saved.status === "missing-pictures") return refuse(409, "missing-pictures", { pictures: saved.pictures });
  return reply(saved.status === "saved" ? 201 : 200, { reference: saved.reference, status: "requested", inAccount: customer !== null && saved.customerUid === customer.uid });
}));

stitching.get("/bookings/my", requireCustomer, route(async ({ customer }) => reply(200, { bookings: await listAppointments(customer.uid) })));

/** The customer accepts a proposed time, asks for another, or cancels. */
const answerWords = z.record(z.string(), z.unknown());
const id = z.string().regex(/^[\w-]{1,64}$/);
stitching.patch("/bookings/:id", requireCustomer, route(async ({ request, customer, params }) => {
  const answer = check(visitAnswer, { ...(await readBody(request, answerWords)), appointment: check(id, params.id) });
  return outcome(await answerVisit(answer, (doc) => doc.get("customerUid") === customer.uid));
}));

/** The same without an account: the reference and the mobile number together show whose appointment it is. */
const guestAnswer = z.strictObject({ who: lookupShape, answer: visitAnswer });
stitching.post("/bookings/answer", route(async ({ request }) => {
  const { who, answer } = await readBody(request, guestAnswer);
  // Counted together with looking an order up, so that nobody can try out numbers here either
  await limit("track", 20, 1000);
  return outcome(await answerVisit(answer, (doc, enquiry) => doc.get("reference") === who.reference && enquiry?.get("customer.phone") === who.phone));
}));

/** Asked for once the customer has agreed, before the first picture. */
stitching.put("/pictures", route(async ({ request }) => {
  if (!z.strictObject({ consent: z.literal(true) }).safeParse(await readJson(request)).success) refuse(422, "no-consent");
  await limit("permit", 30, 600);
  await givePermit();
  return reply(200, {});
}));

/**
 * Receives one reference picture. The browser never talks to the picture
 * storage or sees its keys: the picture comes here, is checked, and is stored
 * privately. "Uploaded" is said only after both storage and database confirm it.
 */
stitching.post("/pictures", route(async ({ request }) => {
  if (!permitId()) refuse(401, "no-permit");
  const form = await readForm(request, pictureLimits.eachBytes + 20_000);
  if (form === "too-large") return refuse(413, "too-large");
  const [name, file] = [form?.get("id"), form?.get("picture")];
  if (typeof name !== "string" || !UUID.test(name) || !(file instanceof File)) return refuse(400, "unreadable");
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length > pictureLimits.eachBytes) refuse(413, "too-large");
  if (!isPicture(bytes)) refuse(422, "bad-picture");
  await limit("picture", 40, 600);
  const allowed = await spendPermit();
  if (typeof allowed === "string") return refuse(allowed === "no-permit" ? 401 : 429, allowed);
  if ((await keepUpload(name, bytes, allowed.permit)) === "used") refuse(409, "used");
  // The scheduled job does this too. Doing it here keeps the promise even if that job stops
  after(() => clearOldUploads(5));
  return reply(201, { id: name });
}));

/** Takes back a picture that has not been sent with a request. */
stitching.delete("/pictures", route(async ({ request }) => {
  const body = z.strictObject({ id: z.string().regex(UUID) }).safeParse(await readJson(request));
  if (!body.success) return refuse(400, "unreadable");
  const permit = permitId();
  return permit && (await removeUpload(body.data.id, permit)) ? reply(200, {}) : refuse(404, "not-found");
}));

/** A question from the contact page. */
export const contact = Router();
contact.post("/", route(async ({ request }) => {
  if (!bookingIsOpen()) refuse(503, "closed");
  const question = await readBody(request, questionShape);
  await limit("question", 5, 100);
  await saveQuestion(question, (accountsAreOpen() ? await getCustomer() : null)?.uid ?? null);
  return reply(201, {});
}));

/** Looks an order or request up without an account. */
export const track = Router();
track.post("/", route(async ({ request }) => {
  if (!accountsAreOpen()) refuse(503, "closed");
  const who = await readBody(request, lookupShape);
  await limit("track", 20, 1000);
  const tracking = await trackOrder(who.reference, who.phone);
  return tracking ? reply(200, { tracking }) : refuse(404, "not-found");
}));
