import { z } from "@/lib/zod";
import { measures, readMeasurements, type MeasureId } from "./measurements";
import {
  dayTimes, fabrics, fits, garmentChoices, methods, occasions, pictureLimits, regions, units, visitContacts, wearers,
  type GarmentChoice, type Unit,
} from "./options";

/**
 * The answers exactly as typed. The browser and the server both check them
 * with the same rules below; only the server's check counts.
 */
export type Draft = {
  name: string; phone: string; email: string;
  garment: string; garmentOther: string; wearer: string;
  fabric: string; fabricNote: string;
  occasion: string; occasionOther: string; fit: string; design: string;
  unit: string; measurements: Partial<Record<string, string>>; measureNote: string;
  /** They cannot measure themselves, so an appointment is needed. */
  unmeasured: boolean;
  method: string; appointmentDate: string; appointmentTime: string;
  visitAddress: string; visitCity: string; visitPincode: string;
  visitContact: string; visitName: string; visitPhone: string;
  /** Ids of pictures that are already stored. */
  pictures: string[]; pictureConsent: boolean;
  region: string; line1: string; line2: string; city: string; state: string; pincode: string; date: string;
  budget: string; instructions: string;
  guardian: boolean; consent: boolean; understood: boolean;
  /** Optional: order updates on WhatsApp. */
  updates: boolean;
};

export const emptyDraft: Draft = {
  name: "", phone: "", email: "",
  garment: "", garmentOther: "", wearer: "",
  fabric: "", fabricNote: "",
  occasion: "", occasionOther: "", fit: "", design: "",
  unit: "in", measurements: {}, measureNote: "", unmeasured: false,
  method: "", appointmentDate: "", appointmentTime: "",
  visitAddress: "", visitCity: "", visitPincode: "", visitContact: "me", visitName: "", visitPhone: "",
  pictures: [], pictureConsent: false,
  region: "", line1: "", line2: "", city: "", state: "", pincode: "", date: "",
  budget: "", instructions: "",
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

const isPincode = (value: string) => /^[1-9]\d{5}$/.test(value.replace(/\s/g, ""));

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
  { id: "you", title: "Your details", check: (d: Draft, add: Report) => {
    if (d.name.trim().length < 2) add("name", "Enter your name.");
    // Automated senders put their links here
    else if (/:\/\/|www\./i.test(d.name)) add("name", "Enter your name without a link.");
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
  { id: "occasion", title: "Occasion and design", check: (d: Draft, add: Report) => {
    if (!has(occasions, d.occasion)) add("occasion", "Choose an occasion.");
    if (d.occasion === "other" && d.occasionOther.trim().length < 3) add("occasionOther", "Tell us the occasion.");
    if (!has(fits, d.fit)) add("fit", "Choose how it should fit.");
  } },
  { id: "measurements", title: "Measurements", check: (d: Draft, add: Report) => {
    if (d.unmeasured) return;
    if (!has(units, d.unit)) return add("unit", "Choose inches or centimetres.");
    // An unknown garment is reported by its own step
    if (!(garmentChoices as readonly string[]).includes(d.garment)) return;
    const { errors, values } = readMeasurements(d.garment, d.unit as Unit, d.measurements);
    for (const [id, message] of errors ?? []) add(`measurements.${id}`, message);
    if (d.garment === "other" && values && !Object.keys(values).length && !d.measureNote.trim()) {
      add("measureNote", "Add a measurement, or write the ones you have here.");
    }
  } },
  { id: "method", title: "How we measure", check: (d: Draft, add: Report) => {
    if (!has(methods, d.method)) add("method", "Choose how you would like to be measured.");
    if (d.method === "online" && d.unmeasured) add("method", "You have not entered measurements. Go back one step, or choose to be measured in person.");
    if (d.method !== "appointment") return;
    checkDate(d.appointmentDate, "appointmentDate", add);
    if (!has(dayTimes, d.appointmentTime)) add("appointmentTime", "Choose a time of day.");
    if (d.visitAddress.trim().length < 4) add("visitAddress", "Enter your address or area.");
    if (d.visitCity.trim().length < 2) add("visitCity", "Enter the city or town.");
    if (d.visitPincode.trim() && !isPincode(d.visitPincode)) add("visitPincode", "A PIN code has 6 digits.");
    if (!has(visitContacts, d.visitContact)) add("visitContact", "Choose whom we should call.");
    if (d.visitContact === "other") {
      if (d.visitName.trim().length < 2) add("visitName", "Enter their name.");
      if (!indianMobile(d.visitPhone)) add("visitPhone", "Enter a 10-digit Indian mobile number.");
    }
  } },
  { id: "pictures", title: "Reference pictures", check: (d: Draft, add: Report) => {
    if (d.pictures.length > pictureLimits.count || new Set(d.pictures).size !== d.pictures.length) add("pictures", `Send up to ${pictureLimits.count} pictures.`);
    if (d.pictures.length && !d.pictureConsent) add("pictureConsent", "Please agree to this, or remove the pictures.");
  } },
  { id: "delivery", title: "Delivery", check: (d: Draft, add: Report) => {
    if (!has(regions, d.region)) add("region", "Choose where it should be delivered.");
    if (d.line1.trim().length < 4) add("line1", "Enter the house number and street.");
    if (d.city.trim().length < 2) add("city", "Enter the city or town.");
    if (d.state.trim().length < 2) add("state", "Enter the state.");
    if (!isPincode(d.pincode)) add("pincode", "A PIN code has 6 digits.");
    if (d.date) checkDate(d.date, "date", add);
  } },
  { id: "budget", title: "Budget and notes", check: (d: Draft, add: Report) => {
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

/** Random ids made in the browser, impossible to guess. */
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Shape and size limits. Unknown fields are refused. */
const draftShape = z.strictObject({
  name: line(80), phone: line(20), email: line(120),
  garment: line(20), garmentOther: line(80), wearer: line(10),
  fabric: line(10), fabricNote: line(300),
  occasion: line(10), occasionOther: line(80), fit: line(10), design: line(1000),
  unit: line(2), measurements: z.partialRecord(z.enum(Object.keys(measures) as [MeasureId, ...MeasureId[]]), line(8)), measureNote: line(500),
  unmeasured: z.boolean(),
  method: line(12), appointmentDate: line(10), appointmentTime: line(10),
  visitAddress: line(160), visitCity: line(60), visitPincode: line(7),
  visitContact: line(10), visitName: line(80), visitPhone: line(20),
  pictures: z.array(z.string().regex(UUID)).max(20), pictureConsent: z.boolean(),
  region: line(10), line1: line(120), line2: line(120), city: line(60), state: line(60), pincode: line(7), date: line(10),
  budget: line(12), instructions: line(1000),
  guardian: z.boolean(), consent: z.boolean(), understood: z.boolean(), updates: z.boolean(),
}) satisfies z.ZodType<Draft>;

/** Checks everything and returns a tidy record holding only what applies to the chosen garment and method. */
export function readEnquiry(input: unknown) {
  const parsed = draftShape.safeParse(input);
  if (!parsed.success) return { ok: false as const, errors: { form: "Some answers could not be read." } as Errors };
  const d = parsed.data;
  const errors = Object.assign({}, ...steps.map((_, i) => checkStep(i, d))) as Errors;
  if (Object.keys(errors).length) return { ok: false as const, errors };

  const text = (value: string) => value.trim() || null;
  const pin = (value: string) => value.replace(/\s/g, "");
  const mobile = (value: string) => `+91${indianMobile(value)}`;
  const garment = d.garment as GarmentChoice;
  /** Null when AFSAIRA still has to measure. */
  const own = d.unmeasured
    ? null
    : { unit: d.unit as Unit, values: readMeasurements(garment, d.unit as Unit, d.measurements).values ?? {}, note: text(d.measureNote) };

  return {
    ok: true as const,
    pictures: d.pictures,
    enquiry: {
      customer: { name: d.name.trim(), phone: mobile(d.phone), email: text(d.email)?.toLowerCase() ?? null },
      garment: { type: garment, other: garment === "other" ? text(d.garmentOther) : null, wearer: d.wearer },
      fabric: { source: d.fabric, note: text(d.fabricNote) },
      occasion: { type: d.occasion, other: d.occasion === "other" ? text(d.occasionOther) : null },
      measurement:
        d.method === "online"
          ? { method: "online" as const, ...own }
          : {
              method: "appointment" as const, ...own,
              /** A request. The appointment is booked only when staff confirm it. */
              preferredDate: d.appointmentDate, preferredTime: d.appointmentTime,
              where: [d.visitAddress.trim(), d.visitCity.trim(), pin(d.visitPincode)].filter(Boolean).join(", "),
              contact: d.visitContact === "other" ? { name: d.visitName.trim(), phone: mobile(d.visitPhone) } : { name: d.name.trim(), phone: mobile(d.phone) },
            },
      design: { fit: d.fit, notes: text(d.design) },
      delivery: {
        region: d.region, line1: d.line1.trim(), line2: d.line2.trim(), city: d.city.trim(), state: d.state.trim(), pincode: pin(d.pincode),
        neededBy: text(d.date), budgetInRupees: d.budget.trim() ? Number(d.budget.replace(/[\s,₹]/g, "")) : null,
      },
      instructions: text(d.instructions),
      consent: { privacy: true, enquiryNotOrder: true, guardian: d.wearer === "girl" ? true : null, pictures: d.pictures.length ? true : null, whatsapp: d.updates },
    },
  };
}

export type Enquiry = Extract<ReturnType<typeof readEnquiry>, { ok: true }>["enquiry"];
