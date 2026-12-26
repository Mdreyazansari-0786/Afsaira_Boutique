import { z } from "zod";
import {
  dayTimes, fabrics, fits, garmentChoices, garmentMeasures, measures, methods, occasions, regions, units, wearers,
  type GarmentChoice, type MeasureId, type Unit,
} from "./options";

/**
 * The answers exactly as typed. The browser and the server both check them
 * with the same rules below; only the server's check counts.
 */
export type Draft = {
  name: string; phone: string; email: string;
  garment: string; garmentOther: string; wearer: string;
  fabric: string; fabricNote: string;
  occasion: string; occasionOther: string;
  method: string; appointmentDate: string; appointmentTime: string;
  unit: string; measurements: Partial<Record<string, string>>; measureNote: string;
  fit: string; notes: string;
  region: string; city: string; pincode: string; date: string; budget: string;
  guardian: boolean; consent: boolean; understood: boolean;
  /** Optional: order updates on WhatsApp. */
  updates: boolean;
};

export const emptyDraft: Draft = {
  name: "", phone: "", email: "",
  garment: "", garmentOther: "", wearer: "",
  fabric: "", fabricNote: "",
  occasion: "", occasionOther: "",
  method: "", appointmentDate: "", appointmentTime: "",
  unit: "in", measurements: {}, measureNote: "",
  fit: "", notes: "",
  region: "", city: "", pincode: "", date: "", budget: "",
  guardian: false, consent: false, understood: false, updates: false,
};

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
const has = (options: object, value: string) => Object.hasOwn(options, value);

export function parseMeasure(value: string) {
  const clean = value.trim().replace(",", ".");
  return /^\d{1,3}(\.\d{1,2})?$/.test(clean) ? Number(clean) : null;
}

type Report = (field: string, message: string) => void;

export function checkDate(value: string, field: string, add: Report) {
  const today = todayInIndia();
  const latest = `${Number(today.slice(0, 4)) + 2}${today.slice(4)}`;
  if (!isDate(value)) add(field, "Choose a date from the calendar.");
  else if (value < today) add(field, "This date has passed. Choose a later one.");
  else if (value > latest) add(field, "Choose a date within the next two years.");
}

/** One entry per step of the form, in order. */
export const steps = [
  { id: "you", title: "About you", check: (d: Draft, add: Report) => {
    if (d.name.trim().length < 2) add("name", "Enter your name.");
    if (!indianMobile(d.phone)) add("phone", "Enter a 10-digit Indian mobile number.");
    if (d.email.trim() && !z.email().safeParse(d.email.trim()).success) add("email", "Check the email address, or leave it empty.");
  } },
  { id: "garment", title: "The garment", check: (d: Draft, add: Report) => {
    if (!(garmentChoices as readonly string[]).includes(d.garment)) add("garment", "Choose a garment.");
    if (d.garment === "other" && d.garmentOther.trim().length < 3) add("garmentOther", "Tell us what you would like made.");
    if (!has(wearers, d.wearer)) add("wearer", "Tell us who will wear it.");
  } },
  { id: "fabric", title: "The fabric", check: (d: Draft, add: Report) => {
    if (!has(fabrics, d.fabric)) add("fabric", "Choose one of the three.");
  } },
  { id: "occasion", title: "The occasion", check: (d: Draft, add: Report) => {
    if (!has(occasions, d.occasion)) add("occasion", "Choose an occasion.");
    if (d.occasion === "other" && d.occasionOther.trim().length < 3) add("occasionOther", "Tell us the occasion.");
  } },
  { id: "method", title: "How we measure", check: (d: Draft, add: Report) => {
    if (!has(methods, d.method)) add("method", "Choose how you would like to be measured.");
    if (d.method === "appointment") {
      checkDate(d.appointmentDate, "appointmentDate", add);
      if (!has(dayTimes, d.appointmentTime)) add("appointmentTime", "Choose a time of day.");
    }
  } },
  { id: "measurements", title: "Measurements", check: (d: Draft, add: Report) => {
    if (d.method !== "online") return;
    if (!has(units, d.unit)) add("unit", "Choose inches or centimetres.");
    // An unknown garment is reported by its own step
    if (!has(garmentMeasures, d.garment)) return;
    const set = garmentMeasures[d.garment as GarmentChoice];
    const perInch = d.unit === "cm" ? 2.54 : 1;
    for (const id of [...set.need, ...set.extra]) {
      const typed = d.measurements[id]?.trim() ?? "";
      if (!typed) {
        if (set.need.includes(id)) add(`measurements.${id}`, "Needed for this garment.");
        continue;
      }
      const value = parseMeasure(typed);
      const { min, max } = measures[id];
      if (value === null) add(`measurements.${id}`, "Use a number, such as 34 or 34.5.");
      else if (value < min * perInch || value > max * perInch) {
        add(`measurements.${id}`, `Please check this. We expect ${Math.floor(min * perInch)} to ${Math.ceil(max * perInch)} ${d.unit === "cm" ? "cm" : "inches"}.`);
      }
    }
    if (d.garment === "other" && !d.measureNote.trim() && !set.extra.some((id) => d.measurements[id]?.trim())) {
      add("measureNote", "Add a measurement, or write the ones you have here.");
    }
  } },
  { id: "design", title: "Design and fit", check: (d: Draft, add: Report) => {
    if (!has(fits, d.fit)) add("fit", "Choose how it should fit.");
  } },
  { id: "delivery", title: "Delivery and budget", check: (d: Draft, add: Report) => {
    if (!has(regions, d.region)) add("region", "Choose where it should be delivered.");
    if (d.city.trim().length < 2) add("city", "Enter the city or town.");
    if (d.pincode.trim() && !/^[1-9]\d{5}$/.test(d.pincode.replace(/\s/g, ""))) add("pincode", "A PIN code has 6 digits.");
    if (d.date) checkDate(d.date, "date", add);
    if (d.budget.trim() && !/^[1-9]\d{1,6}$/.test(d.budget.replace(/[\s,₹]/g, ""))) add("budget", "Enter an amount in rupees, such as 5000.");
  } },
  { id: "review", title: "Review and send", check: (d: Draft, add: Report) => {
    if (d.wearer === "girl" && !d.guardian) add("guardian", "Only a parent or guardian can send this enquiry.");
    if (!d.consent) add("consent", "We need your consent to use these details.");
    if (!d.understood) add("understood", "Please confirm that you have read this.");
  } },
] as const;

export type Errors = Record<string, string>;

export function checkStep(index: number, draft: Draft): Errors {
  const errors: Errors = {};
  steps[index]?.check(draft, (field, message) => (errors[field] ??= message));
  return errors;
}

const line = (max: number) => z.string().max(max);

/** Shape and size limits. Unknown fields are refused. */
const draftShape = z.strictObject({
  name: line(80), phone: line(20), email: line(120),
  garment: line(20), garmentOther: line(80), wearer: line(10),
  fabric: line(10), fabricNote: line(300),
  occasion: line(10), occasionOther: line(80),
  method: line(12), appointmentDate: line(10), appointmentTime: line(10),
  unit: line(2), measurements: z.partialRecord(z.enum(Object.keys(measures) as [MeasureId, ...MeasureId[]]), line(8)), measureNote: line(500),
  fit: line(10), notes: line(1000),
  region: line(10), city: line(60), pincode: line(7), date: line(10), budget: line(12),
  guardian: z.boolean(), consent: z.boolean(), understood: z.boolean(),
  // Missing when the form was opened before this question existed
  updates: z.boolean().default(false),
}) satisfies z.ZodType<Draft>;

/** Checks everything and returns a tidy record holding only what applies to the chosen garment and method. */
export function readEnquiry(input: unknown) {
  const parsed = draftShape.safeParse(input);
  if (!parsed.success) return { ok: false as const, errors: { form: "Some answers could not be read." } as Errors };
  const d = parsed.data;
  const errors = Object.assign({}, ...steps.map((_, i) => checkStep(i, d))) as Errors;
  if (Object.keys(errors).length) return { ok: false as const, errors };

  const garment = d.garment as GarmentChoice;
  const set = garmentMeasures[garment];
  const values = Object.fromEntries(
    [...set.need, ...set.extra].flatMap((id) => {
      const value = parseMeasure(d.measurements[id] ?? "");
      return value === null ? [] : [[id, value]];
    }),
  ) as Partial<Record<MeasureId, number>>;
  const text = (value: string) => value.trim() || null;

  return {
    ok: true as const,
    enquiry: {
      customer: { name: d.name.trim(), phone: `+91${indianMobile(d.phone)}`, email: text(d.email)?.toLowerCase() ?? null },
      garment: { type: garment, other: garment === "other" ? text(d.garmentOther) : null, wearer: d.wearer },
      fabric: { source: d.fabric, note: text(d.fabricNote) },
      occasion: { type: d.occasion, other: d.occasion === "other" ? text(d.occasionOther) : null },
      measurement:
        d.method === "online"
          ? { method: "online" as const, unit: d.unit as Unit, values, note: text(d.measureNote) }
          : { method: "appointment" as const, preferredDate: d.appointmentDate, preferredTime: d.appointmentTime },
      design: { fit: d.fit, notes: text(d.notes) },
      delivery: {
        region: d.region, city: d.city.trim(), pincode: text(d.pincode.replace(/\s/g, "")),
        neededBy: text(d.date), budgetInRupees: d.budget.trim() ? Number(d.budget.replace(/[\s,₹]/g, "")) : null,
      },
      consent: { privacy: true, enquiryNotOrder: true, guardian: d.wearer === "girl" ? true : null, whatsapp: d.updates },
    },
  };
}

export type Enquiry = Extract<ReturnType<typeof readEnquiry>, { ok: true }>["enquiry"];
