import { randomUUID } from "node:crypto";
import { Router } from "express";
import { actionShapes, showcaseUpload } from "@/shared/admin/shapes";
import { enquiryViews, orderViews, quotationViews } from "@/shared/admin/views";
import { pictureLimits } from "@/shared/enquiry/options";
import type { OrderState } from "@/shared/orders/stages";
import { z } from "@/shared/zod";
import { check, outcome, readBody, refuse, requireStaff } from "../http/checks";
import { reply } from "../http/reply";
import { route, type Call } from "../http/route";
import { listActivity } from "../services/activity";
import { runAction } from "../services/admin/actions";
import { getCustomerForStaff, getEnquiryForStaff, listAccounts, listDrafts, listEnquiriesForStaff, listGuests, listQuotations, pictureLinkForStaff, searchCustomers, searchEnquiries, usualTerms } from "../services/admin/enquiries";
import { listMessages } from "../services/admin/messages";
import { cancelOrder, getOrderForStaff, listOrders, listPayments, ordersAt, paymentsSince, report, searchOrders, setStage } from "../services/admin/orders";
import { setupStatus } from "../services/admin/setup";
import { listStaff, type Need } from "../services/admin/staff";
import { confirmAppointment, finishAppointment, listOpenVisits, listPastVisits, proposeAppointment } from "../services/admin/visits";
import { listAlerts } from "../services/alerts";
import { listCategoriesForStaff } from "../services/categories";
import { dashboard } from "../services/dashboard";
import { filmTicket, setPoster } from "../services/film";
import { parcelLabel } from "../services/parcels";
import { isPicture } from "../services/pictures";
import { listQuestions } from "../services/questions";
import { getReceipt } from "../services/receipts";
import { logFailure, readForm } from "../services/request";
import { channels, courierService, env, paymentsMode, razorpayMode } from "../services/services";
import { Refused as CourierRefused } from "../services/shiprocket";
import { addPicture, addToShowcase, getProductForStaff, listGallery, listProducts } from "../services/showcase";
import { readSettings } from "../services/site-settings";

/** The admin area. requireStaff stands in front of every address, and each says which access it needs. */
export const admin = Router();
admin.use(requireStaff());

const id = z.string().regex(/^[\w-]{1,64}$/);
type Read = (call: Call & { after: string | undefined; search: string }) => Promise<Record<string, unknown>>;
/** An address that only shows something. `after` turns the page. */
const show = (path: string, need: Need, work: Read) =>
  admin.get(path, requireStaff(need), route(async (call) => {
    const after = call.query.get("after") ?? "";
    return reply(200, await work({ ...call, after: /^[\w-]{1,128}$/.test(after) ? after : undefined, search: (call.query.get("search") ?? "").trim().slice(0, 80) }));
  }));
const found = <T>(value: T | null | undefined): T => value ?? refuse(404, "not-found");
const viewIn = <T extends object>(views: T, asked: string | null, usual: keyof T) => (asked && Object.hasOwn(views, asked) ? asked : usual) as keyof T & string;

show("/dashboard", undefined, ({ staff }) => dashboard(staff));

// Orders
show("/orders", ["orders", "money"], async ({ query, after, search }) => {
  if (search) return { rows: await searchOrders(search), more: null };
  return listOrders(viewIn(orderViews, query.get("view"), "open"), after);
});
show("/orders/at", ["orders", "money"], async ({ query }) => ({ rows: await ordersAt((query.get("stages") ?? "").split(",").filter(Boolean).slice(0, 12) as OrderState[]) }));
show("/orders/:id", ["orders", "money"], async ({ params }) => ({
  order: found(await getOrderForStaff(params.id ?? "")), courier: courierService() !== null, payments: paymentsMode(), razorpay: razorpayMode(),
}));
show("/receipts/:order/:payment", ["orders", "money"], async ({ params }) => ({ receipt: found(await getReceipt(params.order ?? "", params.payment ?? "", null)) }));

/** Moves an order on, or cancels it, which puts its pieces back on sale. `from` is the step on the screen, so that nobody overwrites a colleague's change. */
const statusShape = z.union([z.strictObject({ to: z.literal("cancelled"), reason: actionShapes["order.cancel"].shape.reason }), actionShapes["order.stage"].omit({ order: true })]);
admin.patch("/orders/:id/status", requireStaff("orders"), route(async ({ request, staff, params }) => {
  const order = check(id, params.id);
  const change = await readBody(request, statusShape);
  return outcome("reason" in change ? await cancelOrder(staff, { order, reason: change.reason }) : await setStage(staff, { order, ...change }));
}));

show("/payments", "money", async ({ after }) => ({ ...(await listPayments(after)), mode: paymentsMode() }));
/** Quoted, and with formulas disarmed: a spreadsheet would run text that starts with = + - or @. */
const cell = (value: string | number) => {
  const text = String(value);
  return `"${(typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
};
/** All payments since a day, to open in a spreadsheet. */
admin.get("/payments.csv", requireStaff("money"), route(async ({ query }) => {
  const since = query.get("since") ?? "";
  const rows = await paymentsSince(/^\d{4}-\d{2}-\d{2}$/.test(since) ? since : "2020-01-01", 10_000);
  const lines = [
    ["Date", "Reference", "Customer", "Received or refunded", "Amount in rupees", "Paid by", "Receipt", "Test", "Note", "Recorded by", "Crossed out because"],
    ...rows.map((p) => [p.paidOn, p.reference, p.name, p.kind === "received" ? "Received" : "Refunded", p.kind === "received" ? p.amount : -p.amount, p.method, p.receipt, p.test ? "Test" : "", p.note ?? "", p.by, p.voided ?? ""]),
  ];
  return new Response(`\uFEFF${lines.map((line) => line.map(cell).join(",")).join("\r\n")}\r\n`, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="afsaira-payments.csv"', "Cache-Control": "no-store" },
  });
}));

/** Opens the shipping label. It shows a customer's address, so the link to it is never stored. */
const page = (status: number, text: string) => new Response(text, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
admin.get("/labels/:id", requireStaff("orders"), route(async ({ params }) => {
  try {
    const link = await parcelLabel(params.id ?? "");
    return link ? new Response(null, { status: 303, headers: { Location: link, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } }) : page(404, "There is no label for this order.");
  } catch (error) {
    if (error instanceof CourierRefused) return page(409, `Shiprocket did not make the label: ${error.message}`);
    logFailure("Label not made", error);
    return page(502, "The label could not be made. Try again in a minute.");
  }
}));

// Custom stitching
show("/stitching/bookings", "enquiries", async ({ query, after }) => {
  if (query.get("view") === "past") return listPastVisits(after);
  return { ...(await listOpenVisits()) };
});
/** `action` is confirm, propose, complete or cancel. Until staff confirm, a request stays a request. */
const [confirmIt, proposeIt] = [actionShapes["appointment.confirm"].omit({ appointment: true }), actionShapes["appointment.propose"].omit({ appointment: true })];
const bookingChange = z.discriminatedUnion("action", [
  confirmIt.extend({ action: z.literal("confirm") }), proposeIt.extend({ action: z.literal("propose") }),
  z.strictObject({ action: z.literal("complete") }), z.strictObject({ action: z.literal("cancel") }),
]);
admin.patch("/stitching/bookings/:id", requireStaff("enquiries"), route(async ({ request, staff, params }) => {
  const appointment = check(id, params.id);
  const change = await readBody(request, bookingChange);
  switch (change.action) {
    case "confirm": return outcome(await confirmAppointment(staff, { appointment, date: change.date, time: change.time }));
    case "propose": return outcome(await proposeAppointment(staff, { appointment, date: change.date, time: change.time, note: change.note }));
    default: return outcome(await finishAppointment(staff, { appointment, to: change.action === "complete" ? "completed" : "cancelled" }));
  }
}));
show("/enquiries", "enquiries", async ({ query, after, search }) => {
  if (search) return { rows: await searchEnquiries(search), more: null };
  return listEnquiriesForStaff(viewIn(enquiryViews, query.get("view"), "todo"), after);
});
show("/enquiries/:id", ["enquiries", "orders"], async ({ params }) => ({ enquiry: found(await getEnquiryForStaff(params.id ?? "")), usual: await usualTerms(), whatsapp: channels().whatsapp !== null }));
/** A customer's reference picture, for staff who handle requests or orders. */
admin.get("/pictures/:enquiry/:index", requireStaff(["enquiries", "orders"]), route(async ({ params }) => {
  const link = await pictureLinkForStaff(params.enquiry ?? "", Number(params.index));
  return link ? new Response(null, { status: 302, headers: { Location: link, "Cache-Control": "private, max-age=60" } }) : refuse(404, "not-found");
}));
show("/quotations", "enquiries", async ({ query, after }) => ({
  ...(query.get("view") === "drafts" ? { rows: [], more: null } : await listQuotations(viewIn(quotationViews, query.get("view"), "all"), after)),
  drafts: query.get("view") === "drafts" ? await listDrafts() : [], usual: await usualTerms(),
}));
show("/questions", "enquiries", async ({ query, after }) => listQuestions(query.get("done") === "true", after));

// Customers
show("/customers", ["enquiries", "orders"], async ({ query, after, search }) => {
  if (search) return { rows: await searchCustomers(search), more: null };
  return query.get("view") === "guests" ? { rows: await listGuests(), more: null } : listAccounts(after);
});
show("/customers/:id", ["enquiries", "orders"], async ({ params }) => ({ customer: found(await getCustomerForStaff(params.id ?? "")) }));

// The website
show("/products", "website", async () => ({ products: await listProducts() }));
show("/products/:id", "website", async ({ params }) => ({ product: found(await getProductForStaff(params.id ?? "")) }));
show("/categories", "website", async () => ({ categories: await listCategoriesForStaff() }));
show("/gallery", "website", async () => ({ pictures: await listGallery(), settings: await readSettings("gallery") }));
/** Receives one picture and its words for the gallery, a product or the homepage. */
admin.post("/showcase", requireStaff("website"), route(async ({ request, staff }) => {
  const form = await readForm(request, pictureLimits.eachBytes + 20_000);
  if (form === "too-large") return refuse(413, "too-large");
  let details: unknown;
  try {
    details = JSON.parse(String(form?.get("details")));
  } catch {
    refuse(400, "unreadable");
  }
  const data = check(showcaseUpload, details);
  const file = form?.get("picture");
  const bytes = file instanceof File ? Buffer.from(await file.arrayBuffer()) : null;
  if (!bytes || !isPicture(bytes)) return refuse(422, "invalid", { errors: { picture: "Choose a JPG, PNG or WebP picture." } });
  return outcome(data.kind === "poster" ? await setPoster(staff, data, bytes) : data.kind === "picture" ? await addPicture(staff, data, bytes) : await addToShowcase(staff, data, bytes), {}, 201);
}));
/** A ticket for sending one film straight to Cloudinary. The secret itself never leaves the server. */
admin.post("/film", requireStaff("website"), route(() => (env("CLOUDINARY_URL") ? reply(200, filmTicket(randomUUID())) : refuse(503, "closed"))));

// Notifications, settings and the rest
show("/notifications", undefined, async ({ staff, query }) => ({ notifications: await listAlerts(staff, query.get("unseen") === "true") }));
show("/messages", ["enquiries", "orders"], async ({ query, after }) => {
  const ways = channels();
  return { ...(await listMessages(query.get("show") === "failed", after)), ways: { email: ways.email !== null, whatsapp: ways.whatsapp !== null, n8n: ways.n8n !== null, staff: ways.staff.length } };
});
show("/settings", ["website", "enquiries"], async () => {
  const [homepage, gallery, booking, areas, store, shop, notifications] = await Promise.all([readSettings("homepage"), readSettings("gallery"), readSettings("booking"), readSettings("areas"), readSettings("store"), readSettings("shop"), readSettings("notifications")]);
  return { settings: { homepage, gallery, booking, areas, store, shop, notifications }, payments: paymentsMode() };
});
show("/staff", "owner", async () => ({ staff: await listStaff() }));
show("/activity", "owner", ({ after }) => listActivity(after));
show("/reports", "money", async ({ query }) => ({ report: await report([3, 6, 12].find((n) => n === Number(query.get("months"))) ?? 6) }));
show("/setup", "owner", setupStatus);

/** Every other change staff can make, by name. The names and what each needs are in services/admin/actions.ts. */
admin.post("/actions", route(async ({ request, staff }) => {
  const { action, ...data } = await readBody(request, z.looseObject({ action: z.string() }), 20_000);
  return outcome(await runAction(staff, action, data));
}));
