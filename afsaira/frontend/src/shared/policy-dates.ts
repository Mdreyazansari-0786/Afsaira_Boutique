// Made by `npm run share` in the backend. Change it there: src/shared/policy-dates.ts
/**
 * The day from which each policy counts, such as "2027-01-15". Null means that it
 * is still a draft. Every consent is stored with the policy that was shown.
 */
export const policyDates: Record<"privacy" | "terms" | "shipping" | "refunds", string | null> = { privacy: null, terms: null, shipping: null, refunds: null };
