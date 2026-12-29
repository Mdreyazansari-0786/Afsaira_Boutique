// Made by `npm run share` in the backend. Change it there: src/shared/format.ts
/** 9500 as ₹9,500. */
export const formatRupees = (amount: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 }).format(amount);
/** A moment as 4 Mar 2027, 3:05 pm in India. */
export const formatMoment = (value: string) => new Date(value).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
/** A day, or a moment, as 4 March 2027 in India. */
export const formatDay = (value: string) =>
  new Date(value.length === 10 ? `${value}T00:00:00+05:30` : value).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata", day: "numeric", month: "long", year: "numeric",
  });
