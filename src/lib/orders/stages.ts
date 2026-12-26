/**
 * The words customers see for each point in an enquiry's life. The ids are
 * stored in the database: change the wording freely, never the ids.
 */
export const enquiryStatuses = {
  new: { label: "Received", text: "We have your enquiry and will read it soon." },
  "in-review": { label: "Being reviewed", text: "We are working out the design and the price." },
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
  cutting: { label: "Cutting", text: "We cut the fabric to your measurements." },
  stitching: { label: "Stitching", text: "The pieces are being sewn together." },
  finishing: { label: "Finishing", text: "Handwork, hems and pressing." },
  ready: { label: "Ready", text: "Your outfit is finished and checked." },
  dispatched: { label: "On its way", text: "Your outfit has left us." },
  delivered: { label: "Delivered", text: "Your outfit has reached you." },
} as const;
export type OrderStage = keyof typeof orderStages;
export const stageIds = Object.keys(orderStages) as OrderStage[];

/** Outside the normal run of stages. */
export const orderPauses = {
  "awaiting-advance": { label: "Waiting for the advance", text: "Work starts once the advance has been arranged." },
  cancelled: { label: "Cancelled", text: "This order was cancelled. Contact us if you have a question about it." },
} as const;
export type OrderState = OrderStage | keyof typeof orderPauses;

export const appointmentPurposes = {
  measurement: { label: "Measurements", text: "We measure you for an outfit." },
  consultation: { label: "Design advice", text: "Talk through a design, fabric or budget." },
  fitting: { label: "A fitting", text: "Try on an outfit we are making." },
} as const;

export const appointmentStatuses = {
  requested: "Waiting for us to confirm",
  confirmed: "Confirmed",
  completed: "Done",
  cancelled: "Cancelled",
} as const;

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
export const orderWords = (id: OrderState) => (own(orderStages, id) ? orderStages[id] : orderPauses[id as keyof typeof orderPauses]);
export const isStage = (id: OrderState): id is OrderStage => own(orderStages, id);
