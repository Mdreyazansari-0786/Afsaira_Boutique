// Made by `npm run share` in the backend. Change it there: src/shared/orders/stages.ts
/**
 * The words customers see for each point in an enquiry's life. The ids are
 * stored in the database: change the wording freely, never the ids.
 */
export const enquiryStatuses = {
  new: { label: "Received", text: "We have your enquiry and will read it soon." },
  "in-review": { label: "Being reviewed", text: "We are working out the design and the price." },
  "needs-info": { label: "We have a question", text: "Please answer it, so that we can work out the design and the price." },
  quoted: { label: "Quotation ready", text: "Please look at the quotation and tell us what you think." },
  "changes-requested": { label: "Changes requested", text: "We are preparing a new quotation with your changes." },
  approved: { label: "Approved", text: "You approved the quotation." },
  declined: { label: "Declined", text: "You declined the quotation, so we have not started any work." },
  closed: { label: "Closed", text: "This enquiry is closed. Contact us if you would like to open it again." },
} as const;
export type EnquiryStatus = keyof typeof enquiryStatuses;

/** The making of an outfit, in order. */
export const orderStages = {
  confirmed: { label: "Confirmed", text: "Your order is in our book. We gather the fabric and trims." },
  cutting: { label: "Cutting", text: "We cut the fabric for you." },
  stitching: { label: "Stitching", text: "The pieces are being sewn together." },
  finishing: { label: "Finishing", text: "Handwork, hems and pressing." },
  "quality-check": { label: "Quality check", text: "We check the size, the seams and the finish." },
  ready: { label: "Ready", text: "Your outfit is finished and checked." },
  dispatched: { label: "On its way", text: "Your outfit has left us." },
  delivered: { label: "Delivered", text: "Your outfit has reached you." },
} as const;
export type OrderStage = keyof typeof orderStages;
export const stageIds = Object.keys(orderStages) as OrderStage[];

/** Finished pieces from the shop skip the making. */
export const shopStages = {
  confirmed: { label: "Confirmed", text: "We are packing your order." },
  ready: { label: "Packed", text: "Your parcel is packed and waits for the courier." },
  dispatched: { label: "On its way", text: "Your parcel has left us." },
  delivered: { label: "Delivered", text: "Your parcel has reached you." },
} as const satisfies Partial<Record<OrderStage, { label: string; text: string }>>;
export const shopStageIds = Object.keys(shopStages) as (keyof typeof shopStages)[];
const shopPauses = {
  "awaiting-advance": { label: "Waiting for payment", text: "We keep these pieces for you for a short time. The order counts once it is paid." },
  cancelled: { label: "Cancelled", text: "This order was cancelled. Contact us if you have a question about it." },
} as const;

/** What somebody looks at before an outfit may leave. All of it has to be right. */
export const qualityChecks = {
  measurements: "The size is right",
  design: "It matches the approved design and quotation",
  seams: "Seams, hooks and zips are firm",
  finish: "Pressed, with no loose threads, marks or stains",
} as const;
export type QualityCheck = keyof typeof qualityChecks;
/** Where an outfit can go back to when something is not right. */
export const reworkStages = ["cutting", "stitching", "finishing"] as const satisfies OrderStage[];

/** Outside the normal run of stages. */
export const orderPauses = {
  "awaiting-advance": { label: "Waiting for the advance", text: "Work starts once we have received the advance." },
  cancelled: { label: "Cancelled", text: "This order was cancelled. Contact us if you have a question about it." },
} as const;
export type OrderState = OrderStage | keyof typeof orderPauses;

export const appointmentPurposes = {
  stitching: { label: "Custom stitching", text: "We talk about your design and note your size." },
  /** Earlier purposes, for appointments that were made with them. */
  measurement: { label: "Measurements", text: "We measure you for an outfit." },
  consultation: { label: "Design advice", text: "Talk through a design, fabric or budget." },
  fitting: { label: "A fitting", text: "Try on an outfit we are making." },
} as const;

export const appointmentStatuses = {
  requested: "Pending",
  confirmed: "Confirmed",
  /** Somebody proposed another time, and the other side has not agreed yet. */
  reschedule: "Reschedule requested",
  completed: "Completed",
  cancelled: "Cancelled",
} as const;
export type AppointmentStatus = keyof typeof appointmentStatuses;
export const openAppointments = ["requested", "reschedule", "confirmed"] as const satisfies AppointmentStatus[];

export const deliveryMethods = {
  courier: "Courier",
  hand: "Delivered by AFSAIRA",
  pickup: "Collected in person",
} as const;

export const paymentMethods = { upi: "UPI", cash: "Cash", bank: "Bank transfer", card: "Card machine", other: "Other" } as const;

const own = <T extends object>(options: T, id: unknown): id is keyof T => typeof id === "string" && Object.hasOwn(options, id);

/** Unknown values fall back to something true rather than breaking the page. */
export const enquiryStatus = (id: unknown): EnquiryStatus => (own(enquiryStatuses, id) ? id : "in-review");
export const orderState = (id: unknown): OrderState => (own(orderStages, id) || own(orderPauses, id) ? (id as OrderState) : "confirmed");
export const orderWords = (id: OrderState, shop = false): { label: string; text: string } =>
  shop
    ? ({ ...orderStages, ...shopStages, ...shopPauses } as Record<OrderState, { label: string; text: string }>)[id]
    : own(orderStages, id) ? orderStages[id] : orderPauses[id as keyof typeof orderPauses];
export const isStage = (id: OrderState): id is OrderStage => own(orderStages, id);
