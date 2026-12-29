// Made by `npm run share` in the backend. Change it there: src/shared/enquiry/options.ts
import { garments, type GarmentId } from "@/shared/content/garments";

/**
 * Choices in the booking form, and the words for answers to the earlier, longer
 * form. The ids are stored with each enquiry: change the labels freely, never the ids.
 */
export const garmentChoices = [...(Object.keys(garments) as GarmentId[]), "other"] as const;
export type GarmentChoice = GarmentId | "other";
export const garmentLabel = (id: string) => (Object.hasOwn(garments, id) ? garments[id as GarmentId].name : "Something else");

export const wearers = { woman: "A woman", girl: "A girl under 18" } as const;

/* From here to `units`: only read, for enquiries sent with the earlier form. */

export const fabrics = {
  own: { label: "I have a fabric", text: "We check it with you before cutting." },
  arrange: { label: "AFSAIRA finds it", text: "We source a fabric that suits the design and budget." },
  consult: { label: "Help me decide", text: "We talk it through with you first." },
} as const;

export const occasions = {
  daily: "Daily wear",
  office: "Office wear",
  festive: "Festive",
  wedding: "Wedding",
  bridal: "Bridal",
  party: "Party",
  other: "Something else",
} as const;

export const methods = {
  online: { label: "I measured at home", text: "Use the measurements from the last step." },
  appointment: { label: "Measure me in person", text: "Ask for a day. We contact you to confirm it." },
} as const;

export const dayTimes = {
  morning: { label: "Morning", text: "Before 12 noon" },
  afternoon: { label: "Afternoon", text: "12 noon to 4 pm" },
  evening: { label: "Evening", text: "After 4 pm" },
} as const;

export const fits = {
  fitted: { label: "Fitted", text: "Close to the body" },
  regular: { label: "Regular", text: "Skims the body" },
  relaxed: { label: "Relaxed", text: "Loose and easy" },
} as const;

export const regions = {
  "delhi-ncr": { label: "Delhi NCR", text: "Delhi, Gurugram, Noida, Ghaziabad, Faridabad" },
  india: { label: "Elsewhere in India", text: "We tell you first whether we can deliver there." },
} as const;

export const units = { in: "Inches", cm: "Centimetres" } as const;
export type Unit = keyof typeof units;

/**
 * Every picture is checked, made smaller on the customer's device, then sent by
 * itself. `originalBytes` is the largest file we try to open, `eachBytes` the
 * largest that is sent and stored.
 */
export const pictureLimits = {
  count: 5, originalBytes: 20_000_000, eachBytes: 800_000, types: ["image/jpeg", "image/png", "image/webp"],
  /** A picture that never becomes part of an enquiry is deleted after this. */
  keepHours: 24,
} as const;
