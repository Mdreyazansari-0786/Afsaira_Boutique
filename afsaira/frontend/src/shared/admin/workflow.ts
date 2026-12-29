// Made by `npm run share` in the backend. Change it there: src/shared/admin/workflow.ts
import type { EnquiryStatus, OrderState } from "@/shared/orders/stages";

/**
 * The way every outfit goes, from the first message to the door. Each enquiry or
 * order stands at exactly one step, worked out from what is stored about it.
 */
export const workflow = {
  new: "New enquiry",
  review: "Review and quotation",
  info: "More information",
  approval: "Customer approval",
  advance: "Advance payment",
  production: "Production",
  quality: "Quality check",
  balance: "Balance payment",
  dispatch: "Dispatch",
  way: "On its way",
  delivered: "Delivered",
} as const;
export type Step = keyof typeof workflow;
export const steps = Object.keys(workflow) as Step[];

const early: Record<EnquiryStatus, Step | null> = {
  new: "new", "in-review": "review", "changes-requested": "review", "needs-info": "info", quoted: "approval", approved: "advance", declined: null, closed: null,
};
export const enquiryStep = (status: EnquiryStatus) => early[status];

/** `owes` is true while the balance still has to be paid before the outfit may leave. */
export function orderStep(stage: OrderState, owes: boolean, shop = false): Step | null {
  if (stage === "cancelled") return null;
  if (stage === "awaiting-advance") return "advance";
  if (stage === "quality-check") return "quality";
  // Finished pieces only have to be packed and sent
  if (shop && stage === "confirmed") return "dispatch";
  if (stage === "ready") return owes ? "balance" : "dispatch";
  if (stage === "dispatched") return "way";
  return stage === "delivered" ? "delivered" : "production";
}
