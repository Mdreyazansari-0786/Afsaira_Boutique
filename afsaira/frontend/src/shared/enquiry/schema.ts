// Made by `npm run share` in the backend. Change it there: src/shared/enquiry/schema.ts
import type { GarmentChoice, Unit } from "./options";
import type { MeasureId } from "./measurements";

/** Checks used by more than one form. */

/** Today's date in India as YYYY-MM-DD, whatever clock the device or server uses. */
export const todayInIndia = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

/** Ten digits, or null. Accepts spaces, dashes and a leading +91, 91 or 0. */
export function indianMobile(value: string) {
  const digits = value.replace(/[\s()-]/g, "").replace(/^(\+91|91(?=\d{10}$)|0)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

const isDate = (value: string) => {
  const time = Date.parse(`${value}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
};

export function checkDate(value: string, field: string, add: (field: string, message: string) => void) {
  const today = todayInIndia();
  const latest = `${Number(today.slice(0, 4)) + 2}${today.slice(4)}`;
  if (!isDate(value)) add(field, "Choose a date from the calendar.");
  else if (value < today) add(field, "This date has passed. Choose a later one.");
  else if (value > latest) add(field, "Choose a date within the next two years.");
}

/** Random ids made in the browser, impossible to guess. */
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/**
 * An enquiry as it is stored. The fields marked "earlier form" exist only on
 * enquiries sent before 28 December 2026. Nothing writes them any more.
 */
export type StoredEnquiry = {
  customer: { name: string; phone: string; email: string | null };
  garment: { type: GarmentChoice; other: string | null; wearer: string };
  design: { notes: string | null; fit?: string; idea?: { id: string; caption: string; src: string | null } | null };
  instructions: string | null;
  visit?: { type: "store" | "home"; date: string; time: string };
  delivery?: { region?: string; line1?: string; line2?: string; city: string; state?: string; pincode?: string; neededBy?: string | null; budgetInRupees?: number | null };
  /** Earlier form */
  fabric?: { source: string; note: string | null };
  /** Earlier form */
  occasion?: { type: string; other: string | null };
  /** Earlier form */
  measurement?: {
    method: string; unit?: Unit; values?: Partial<Record<MeasureId, number>>; note?: string | null;
    preferredDate?: string; preferredTime?: string; where?: string; contact?: { name: string; phone: string };
  };
};
