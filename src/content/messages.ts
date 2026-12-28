import bandhani from "@/assets/photos/bandhani-magenta.webp";
import dressForm from "@/assets/photos/dress-form.webp";
import embroidery from "@/assets/photos/embroidery.webp";
import fabricStack from "@/assets/photos/fabric-stack.webp";
import lehengaTwirl from "@/assets/photos/lehenga-twirl.webp";
import machine from "@/assets/photos/machine.webp";
import measuring from "@/assets/photos/measuring.webp";
import parcel from "@/assets/photos/parcel.webp";
import silkPaisley from "@/assets/photos/silk-paisley.webp";
import tapeHands from "@/assets/photos/tape-hands.webp";
import type { StaticImageData } from "next/image";

/**
 * The words of every automatic message. Nothing here holds a home address, a
 * measurement or a picture: messages can be read over someone's shoulder.
 */
export type Vars = {
  name: string; garment: string; reference: string;
  amount?: string | null; left?: string | null; advance?: string | null; date?: string | null; time?: string | null; place?: string | null;
  courier?: string | null; tracking?: string | null; answer?: string | null; problem?: string | null; purpose?: string | null;
  note?: string | null;
  /** The courier collects the money. */
  cod?: boolean;
  /** Paid with Razorpay's test keys. The email then says so, and no WhatsApp message goes out. */
  test?: boolean;
};

type CustomerMessage = {
  subject: (v: Vars) => string;
  text: (v: Vars) => (string | false | null | undefined)[];
  button: string;
  photo: StaticImageData;
  /**
   * WhatsApp sends only wording that Meta has approved. Create a template with
   * this name and these words in WhatsApp Manager, category "Utility". The
   * numbers stand for `values`, in order. Change both together or not at all.
   */
  whatsapp: { name: string; words: string; values: (v: Vars) => string[] };
};

const outfit = (v: Vars) => `your ${v.garment.toLowerCase()}`;
const stop = "Reply STOP if you do not want these updates.";

export const customerMessages = {
  "booking-received": {
    subject: (v) => `We have your booking request ${v.reference}`,
    text: (v) => [`Thank you. You asked for ${v.date} at ${v.time}, about ${outfit(v)}.`, "This is a request, not a confirmed appointment. We check it ourselves, then confirm it or propose another time.", `Your reference is ${v.reference}. Please keep it.`],
    button: "Follow your request", photo: fabricStack,
    whatsapp: { name: "afsaira_booking_received", words: `Hello {{1}}, AFSAIRA has your booking request {{2}} for {{3}} at {{4}}. It is not confirmed yet. We confirm it or propose another time. ${stop}`, values: (v) => [v.name, v.reference, v.date ?? "", v.time ?? ""] },
  },
  "info-needed": {
    subject: (v) => `A question about ${v.reference}`,
    text: (v) => [`To work out the design and the price of ${outfit(v)}, we need one more thing from you.`, "You can read our question and answer it in your account. If you have no account, please contact us."],
    button: "Answer our question", photo: measuring,
    whatsapp: { name: "afsaira_info_needed", words: `Hello {{1}}, AFSAIRA has a question about your enquiry {{2}}. Please sign in to your account on our website to answer it, or reply here. ${stop}`, values: (v) => [v.name, v.reference] },
  },
  "quotation-ready": {
    subject: (v) => `Your quotation for ${v.reference} is ready`,
    text: (v) => [`We have worked out the design and the price of ${outfit(v)}.`, v.date && `The price is held until ${v.date}. You can approve it, ask for changes or decline it.`, "Nothing is made until you approve."],
    button: "See your quotation", photo: silkPaisley,
    whatsapp: { name: "afsaira_quotation_ready", words: `Hello {{1}}, your AFSAIRA quotation for {{2}} is ready. The price is held until {{3}}. Sign in to your account on our website to answer it. ${stop}`, values: (v) => [v.name, v.reference, v.date ?? ""] },
  },
  "quotation-approved": {
    subject: (v) => `You approved the quotation for ${v.reference}`,
    text: (v) => [`Thank you. We have your approval of the quotation for ${outfit(v)}.`, v.advance ? `Work starts once we have the advance of ${v.advance}. Your account shows how to pay it.` : `No advance is needed, so your order is confirmed. It should be ready by about ${v.date}.`],
    button: "Open your order", photo: tapeHands,
    whatsapp: { name: "afsaira_quotation_approved", words: `Hello {{1}}, thank you. AFSAIRA has your approval of the quotation for {{2}}. Your account on our website shows the next step and anything to pay. ${stop}`, values: (v) => [v.name, v.reference] },
  },
  "advance-received": {
    subject: (v) => `We have your advance, and ${v.reference} is confirmed`,
    text: (v) => [`Thank you. We have received ${v.amount}, and with it the advance for ${outfit(v)}. Your order is confirmed.`, v.left ? `${v.left} is left to pay before it leaves us.` : "Nothing is left to pay.", `It should be ready by about ${v.date}. We tell you if that changes.`],
    button: "Follow your order", photo: silkPaisley,
    whatsapp: { name: "afsaira_advance_received", words: `Hello {{1}}, AFSAIRA has received {{2}} as the advance for your order {{3}}, which is now confirmed. It should be ready by about {{4}}. ${stop}`, values: (v) => [v.name, v.amount ?? "", v.reference, v.date ?? ""] },
  },
  "order-confirmed": {
    subject: (v) => `Your order ${v.reference} is confirmed`,
    text: (v) => [`Your order for ${outfit(v)} is confirmed, and we can begin.`, v.amount && `We have received ${v.amount} so far.`, v.left && `${v.left} is left to pay before it leaves us.`, v.date && `It should be ready by about ${v.date}. We tell you if that changes.`],
    button: "Follow your order", photo: fabricStack,
    whatsapp: { name: "afsaira_order_confirmed", words: `Hello {{1}}, your AFSAIRA order {{2}} is confirmed. It should be ready by about {{3}}. ${stop}`, values: (v) => [v.name, v.reference, v.date ?? ""] },
  },
  "shop-confirmed": {
    subject: (v) => `Your order ${v.reference} is confirmed`,
    text: (v) => [`Thank you. Your order of ${v.garment} is confirmed.`, v.cod ? `You pay ${v.amount} in cash when your parcel arrives.` : `We have received ${v.amount}. Nothing is left to pay.`, "We tell you when it leaves us."],
    button: "Follow your order", photo: parcel,
    whatsapp: { name: "afsaira_shop_order_confirmed", words: `Hello {{1}}, your AFSAIRA order {{2}} is confirmed. We tell you when it leaves us. ${stop}`, values: (v) => [v.name, v.reference] },
  },
  "production-started": {
    subject: (v) => `Work on ${v.reference} has started`,
    text: (v) => [`We have started making ${outfit(v)}.`, `It should be ready by about ${v.date}. Your account shows each step.`],
    button: "Follow your order", photo: machine,
    whatsapp: { name: "afsaira_production_started", words: `Hello {{1}}, AFSAIRA has started making your order {{2}}. It should be ready by about {{3}}. Your account on our website shows each step. ${stop}`, values: (v) => [v.name, v.reference, v.date ?? ""] },
  },
  "payment-received": {
    subject: (v) => `We have received ${v.amount} for ${v.reference}`,
    text: (v) => [`Thank you. We have received ${v.amount} for ${outfit(v)}.`, v.left ? `${v.left} is left to pay.` : "Nothing is left to pay."],
    button: "Open your order", photo: embroidery,
    whatsapp: { name: "afsaira_payment_received", words: `Hello {{1}}, AFSAIRA has received {{2}} for your order {{3}}. Thank you. ${stop}`, values: (v) => [v.name, v.amount ?? "", v.reference] },
  },
  "refund-made": {
    subject: (v) => `We have refunded ${v.amount} for ${v.reference}`,
    text: (v) => [`We have refunded ${v.amount} for order ${v.reference}, to the way you paid.`, "Your bank may take a few days to show it."],
    button: "Open your order", photo: fabricStack,
    whatsapp: { name: "afsaira_refund_made", words: `Hello {{1}}, AFSAIRA has refunded {{2}} for your order {{3}}, to the way you paid. Your bank may take a few days to show it. ${stop}`, values: (v) => [v.name, v.amount ?? "", v.reference] },
  },
  "date-changed": {
    subject: (v) => `A new date for ${v.reference}`,
    text: (v) => [`The date for ${outfit(v)} has changed. It should now be ready by about ${v.date}.`, "If that is a problem, please tell us."],
    button: "Open your order", photo: measuring,
    whatsapp: { name: "afsaira_date_changed", words: `Hello {{1}}, the date for your AFSAIRA order {{2}} has changed. It should now be ready by about {{3}}. Please tell us if that is a problem. ${stop}`, values: (v) => [v.name, v.reference, v.date ?? ""] },
  },
  "balance-needed": {
    subject: (v) => `${v.reference} is finished, and ${v.left} is left to pay`,
    text: (v) => [`We have finished and checked ${outfit(v)}.`, `${v.left} is left to pay. We send your outfit once it has arrived. Your account shows how to pay it.`],
    button: "Open your order", photo: tapeHands,
    whatsapp: { name: "afsaira_balance_needed", words: `Hello {{1}}, your AFSAIRA order {{2}} is finished and checked. {{3}} is left to pay before we send it. Your account on our website shows how to pay it. ${stop}`, values: (v) => [v.name, v.reference, v.left ?? ""] },
  },
  "order-ready": {
    subject: (v) => `Your order ${v.reference} is ready to be sent`,
    text: (v) => [`We have finished and checked ${outfit(v)}, and it is ready to be sent.`, v.left && `${v.left} is still left to pay, as we agreed with you.`, "We tell you when it leaves us."],
    button: "Open your order", photo: dressForm,
    whatsapp: { name: "afsaira_ready_for_dispatch", words: `Hello {{1}}, your AFSAIRA order {{2}} is finished, checked and ready to be sent. We tell you when it leaves us. ${stop}`, values: (v) => [v.name, v.reference] },
  },
  "order-sent": {
    subject: (v) => `Your order ${v.reference} is on its way`,
    text: (v) => [`We have sent ${outfit(v)}.`, v.courier && `It is with ${v.courier}.${v.tracking ? ` The tracking number is ${v.tracking}.` : ""}`],
    button: "Follow your parcel", photo: parcel,
    whatsapp: { name: "afsaira_order_sent", words: `Hello {{1}}, your AFSAIRA order {{2}} is on its way with {{3}}. You can follow it on our website. ${stop}`, values: (v) => [v.name, v.reference, v.courier ?? "AFSAIRA"] },
  },
  "order-delivered": {
    subject: (v) => `Your order ${v.reference} has arrived`,
    text: (v) => [`We are told that ${outfit(v)} has reached you. We hope you love wearing it.`, "If something is not right, or it has not arrived, please contact us soon."],
    button: "Open your order", photo: lehengaTwirl,
    whatsapp: { name: "afsaira_order_delivered", words: `Hello {{1}}, your AFSAIRA order {{2}} has been delivered. If something is not right, please tell us soon. ${stop}`, values: (v) => [v.name, v.reference] },
  },
  "order-cancelled": {
    subject: (v) => `Your order ${v.reference} is cancelled`,
    text: (v) => [`Your order for ${v.garment.toLowerCase()} is cancelled.`, "If you have paid something, or did not expect this, please contact us."],
    button: "Open your order", photo: bandhani,
    whatsapp: { name: "afsaira_order_cancelled", words: `Hello {{1}}, your AFSAIRA order {{2}} is cancelled. If you have paid something or did not expect this, please contact us. ${stop}`, values: (v) => [v.name, v.reference] },
  },
  "visit-confirmed": {
    subject: (v) => `Your appointment on ${v.date}`,
    text: (v) => [`Your appointment is confirmed for ${v.date} at ${v.time}.`, `Where: ${v.place}`, "If you cannot come, please tell us."],
    button: "See your appointments", photo: measuring,
    whatsapp: { name: "afsaira_visit_confirmed", words: `Hello {{1}}, your AFSAIRA appointment is confirmed for {{2}} at {{3}}. If you cannot come, please tell us. ${stop}`, values: (v) => [v.name, v.date ?? "", v.time ?? ""] },
  },
  "visit-moved": {
    subject: (v) => `Your appointment is now on ${v.date}`,
    text: (v) => [`Your appointment has a new time: ${v.date} at ${v.time}.`, `Where: ${v.place}`, "If this does not suit you, please tell us."],
    button: "See your appointments", photo: measuring,
    whatsapp: { name: "afsaira_visit_moved", words: `Hello {{1}}, your AFSAIRA appointment has a new time: {{2}} at {{3}}. If this does not suit you, please tell us. ${stop}`, values: (v) => [v.name, v.date ?? "", v.time ?? ""] },
  },
  "visit-proposed": {
    subject: () => "Another time for your appointment?",
    text: (v) => [`The time you asked for does not work for us. Would ${v.date} at ${v.time} suit you?`, v.note, "We keep this time for you until you answer. Please accept it or choose another."],
    button: "Answer us", photo: measuring,
    whatsapp: { name: "afsaira_visit_proposed", words: `Hello {{1}}, AFSAIRA proposes another time for your appointment: {{2}} at {{3}}. Please accept it or choose another on our website. ${stop}`, values: (v) => [v.name, v.date ?? "", v.time ?? ""] },
  },
  "visit-cancelled": {
    subject: () => "Your appointment is cancelled",
    text: (v) => [v.date ? `Your appointment on ${v.date} is cancelled.` : "Your appointment is cancelled.", "Contact us to find another time."],
    button: "Ask for another time", photo: tapeHands,
    whatsapp: { name: "afsaira_visit_cancelled", words: `Hello {{1}}, your AFSAIRA appointment is cancelled. Please contact us to find another time. ${stop}`, values: (v) => [v.name] },
  },
} satisfies Record<string, CustomerMessage>;

type StaffMessage = { subject: (v: Vars) => string; text: (v: Vars) => (string | false | null | undefined)[] };

/** Alerts to AFSAIRA itself, by email. They leave the customer's name and number out. */
export const staffMessages = {
  "staff-enquiry": { subject: () => "New customer enquiry", text: () => ["Somebody sent a question from the contact page."] },
  "staff-customer": { subject: () => "New customer account", text: () => ["Somebody opened an account on the website."] },
  "staff-order": { subject: (v) => `New order ${v.reference}: ${v.amount}`, text: (v) => [`${v.garment}, ${v.amount}.`, v.cod ? "Cash on delivery: the courier collects the money." : "Paid online.", "Pack it and book a courier."] },
  "staff-answer": { subject: (v) => `${v.reference}: quotation ${v.answer}`, text: (v) => [`The customer ${v.answer === "approved" ? "approved the quotation" : v.answer === "declined" ? "declined the quotation" : "asked for changes to the quotation"}.`] },
  "staff-info": { subject: (v) => `${v.reference}: the customer answered`, text: () => ["The customer has answered your question. You can go on with the quotation."] },
  "staff-payment": { subject: (v) => `${v.reference}: ${v.amount} paid online`, text: (v) => [`${v.amount} has arrived through Razorpay.`, v.problem ?? (v.left ? `${v.left} is left to pay.` : "Nothing is left to pay.")] },
  "staff-refund": { subject: (v) => `${v.reference}: a refund did not go through`, text: (v) => [`Razorpay could not send back ${v.amount}.`, "Look at the payment in the Razorpay dashboard. The customer's page says that you are arranging it."] },
  "staff-visit": { subject: (v) => `New stitching booking ${v.reference}`, text: (v) => [`${v.garment}, ${v.date} at ${v.time}. ${v.place}.`, "The time is held. Confirm it or propose another."] },
  "staff-visit-answer": { subject: (v) => `${v.reference || "An appointment"}: the customer ${v.answer} ${v.date}`, text: (v) => [`The customer ${v.answer} ${v.date} at ${v.time}.`, v.answer === "accepted" ? "The appointment is confirmed." : "Confirm it or propose another time."] },
  "staff-visit-off": { subject: () => "A customer cancelled an appointment", text: (v) => [v.date ? `The appointment on ${v.date} was cancelled by the customer.` : "An appointment request was cancelled by the customer."] },
  "staff-reply": { subject: () => "A customer wrote on WhatsApp", text: (v) => [v.reference && `About ${v.reference}:`, v.answer ?? "They sent something that is not text, such as a picture.", "Answer them from the page below. Replies to our automatic updates arrive only here."] },
  "staff-parcel": { subject: (v) => `${v.reference}: problem with the parcel`, text: (v) => [`${v.courier ?? "The courier"} reports: ${v.problem}.`, "Look in Shiprocket for what to do next."] },
} satisfies Record<string, StaffMessage>;

export type CustomerEvent = keyof typeof customerMessages;
export type StaffEvent = keyof typeof staffMessages;
export type MessageEvent = CustomerEvent | StaffEvent;
export const isStaffEvent = (event: string): event is StaffEvent => Object.hasOwn(staffMessages, event);

/** Short names for the staff's list of messages. */
export const messageNames: Record<MessageEvent, string> = {
  "booking-received": "Booking request received", "info-needed": "Question asked", "quotation-ready": "Quotation ready", "quotation-approved": "Quotation approved", "advance-received": "Advance received", "order-confirmed": "Order confirmed", "shop-confirmed": "Shop order confirmed", "production-started": "Production started",
  "payment-received": "Payment received", "refund-made": "Refund made", "date-changed": "New date", "balance-needed": "Balance needed", "order-ready": "Ready for dispatch", "order-sent": "Order dispatched",
  "order-delivered": "Order delivered", "order-cancelled": "Order cancelled", "visit-confirmed": "Appointment confirmed", "visit-moved": "Appointment rescheduled", "visit-proposed": "Another time proposed", "visit-cancelled": "Appointment cancelled",
  "staff-enquiry": "Alert: customer enquiry", "staff-customer": "Alert: new customer", "staff-order": "Alert: new product order", "staff-visit-answer": "Alert: appointment answered", "staff-answer": "Alert: quotation answered", "staff-info": "Alert: question answered", "staff-payment": "Alert: paid online", "staff-refund": "Alert: refund failed", "staff-visit": "Alert: new stitching booking",
  "staff-visit-off": "Alert: appointment cancelled", "staff-parcel": "Alert: parcel problem", "staff-reply": "Alert: WhatsApp reply",
};
