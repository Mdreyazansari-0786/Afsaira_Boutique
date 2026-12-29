// Made by `npm run share` in the backend. Change it there: src/shared/orders/refunds.ts
/** How far a refund through Razorpay has come. */
export const refundStates = { pending: "On its way", processed: "Made", failed: "Did not go through" } as const;
export type RefundState = keyof typeof refundStates;
