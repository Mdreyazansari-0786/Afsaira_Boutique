// Made by `npm run share` in the backend. Change it there: src/shared/admin/views.ts
import type { EnquiryStatus, OrderState } from "@/shared/orders/stages";

/** The ready-made filters above the staff's lists. */

export const enquiryViews = {
  todo: { label: "To answer", statuses: ["new", "in-review", "changes-requested"] },
  new: { label: "New", statuses: ["new"] },
  review: { label: "In review", statuses: ["in-review", "changes-requested"] },
  info: { label: "Waiting for information", statuses: ["needs-info"] },
  waiting: { label: "Waiting for approval", statuses: ["quoted"] },
  approved: { label: "Approved", statuses: ["approved"] },
  finished: { label: "Declined and closed", statuses: ["declined", "closed"] },
} as const satisfies Record<string, { label: string; statuses: EnquiryStatus[] }>;
export type EnquiryViewName = keyof typeof enquiryViews;

export const quotationViews = {
  all: { label: "All sent", statuses: ["quoted", "changes-requested", "approved", "declined"] },
  waiting: { label: "With the customer", statuses: ["quoted"] },
  changes: { label: "Changes requested", statuses: ["changes-requested"] },
  approved: { label: "Approved", statuses: ["approved"] },
  declined: { label: "Declined", statuses: ["declined"] },
} as const satisfies Record<string, { label: string; statuses: EnquiryStatus[] }>;
export type QuotationViewName = keyof typeof quotationViews;

export const orderViews = {
  open: { label: "In progress", stages: ["awaiting-advance", "confirmed", "cutting", "stitching", "finishing", "quality-check", "ready", "dispatched"] },
  advance: { label: "Waiting for the advance", stages: ["awaiting-advance"] },
  making: { label: "Being made", stages: ["confirmed", "cutting", "stitching", "finishing"] },
  quality: { label: "Quality check", stages: ["quality-check"] },
  ready: { label: "Ready", stages: ["ready"] },
  sent: { label: "On its way", stages: ["dispatched"] },
  delivered: { label: "Delivered", stages: ["delivered"] },
  cancelled: { label: "Cancelled", stages: ["cancelled"] },
} as const satisfies Record<string, { label: string; stages: OrderState[] }>;
export type OrderViewName = keyof typeof orderViews;
