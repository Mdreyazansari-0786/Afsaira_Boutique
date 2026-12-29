// Made by `npm run share` in the backend. Change it there: src/shared/booking/schema.ts
import { garmentChoices, pictureLimits, wearers, type GarmentChoice } from "@/shared/enquiry/options";
import { indianMobile, UUID } from "@/shared/enquiry/schema";
import { z } from "@/shared/zod";
import { isVisitType, type VisitType } from "./slots";

/**
 * The booking form, exactly as typed. It never asks for a body measurement:
 * AFSAIRA measures at the appointment. The browser and the server use the same
 * checks; only the server's count.
 */
export type BookingDraft = {
  visit: string; date: string; time: string;
  line1: string; line2: string; city: string; pincode: string;
  garment: string; garmentOther: string; wearer: string; design: string;
  /** A picture chosen in the gallery or the shop. */
  idea: string;
  pictures: string[]; pictureConsent: boolean;
  name: string; phone: string; email: string; notes: string;
  guardian: boolean; consent: boolean; updates: boolean;
};
export const emptyBooking: BookingDraft = {
  visit: "", date: "", time: "", line1: "", line2: "", city: "", pincode: "", garment: "", garmentOther: "", wearer: "woman", design: "", idea: "",
  pictures: [], pictureConsent: false, name: "", phone: "", email: "", notes: "", guardian: false, consent: false, updates: false,
};

export type Errors = Record<string, string>;
type Report = (field: string, message: string) => void;

/** The three parts of the form, in order. */
export const parts = [
  { id: "visit", title: "Your appointment", check: (d: BookingDraft, add: Report) => {
    if (!isVisitType(d.visit)) add("visit", "Choose where we should meet.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date)) add("date", "Choose a day.");
    if (!/^\d{2}:\d{2}$/.test(d.time)) add("time", "Choose a time.");
    if (d.visit !== "home") return;
    if (d.line1.trim().length < 4) add("line1", "Enter the house number and street.");
    if (d.city.trim().length < 2) add("city", "Enter the city or town.");
    if (!/^[1-9]\d{5}$/.test(d.pincode.replace(/\s/g, ""))) add("pincode", "A PIN code has 6 digits.");
  } },
  { id: "design", title: "Your design", check: (d: BookingDraft, add: Report) => {
    if (!(garmentChoices as readonly string[]).includes(d.garment)) add("garment", "Choose what you would like made.");
    if (d.garment === "other" && d.garmentOther.trim().length < 3) add("garmentOther", "Tell us what you would like made.");
    if (!Object.hasOwn(wearers, d.wearer)) add("wearer", "Tell us who will wear it.");
    if (d.pictures.length > pictureLimits.count || new Set(d.pictures).size !== d.pictures.length) add("pictures", `Send up to ${pictureLimits.count} pictures.`);
    if (d.pictures.length && !d.pictureConsent) add("pictureConsent", "Please agree to this, or remove the pictures.");
  } },
  { id: "you", title: "Your details", check: (d: BookingDraft, add: Report) => {
    if (d.name.trim().length < 2) add("name", "Enter your name.");
    // Automated senders put their links here
    else if (/:\/\/|www\./i.test(d.name)) add("name", "Enter your name without a link.");
    if (!indianMobile(d.phone)) add("phone", "Enter a 10-digit Indian mobile number.");
    if (!z.email().safeParse(d.email.trim()).success) add("email", "Enter your email address. We send the confirmation there.");
    if (d.wearer === "girl" && !d.guardian) add("guardian", "Only a parent or guardian can book for a child.");
    if (!d.consent) add("consent", "We need your consent to use these details.");
  } },
] as const;

export function checkPart(index: number, draft: BookingDraft): Errors {
  const errors: Errors = {};
  parts[index]?.check(draft, (field, message) => (errors[field] ??= message));
  return errors;
}

const line = (max: number) => z.string().max(max);
/** Shape and size limits. Unknown fields are refused. */
const shape = z.strictObject({
  visit: line(10), date: line(10), time: line(5), line1: line(120), line2: line(120), city: line(60), pincode: line(7),
  garment: line(20), garmentOther: line(80), wearer: line(10), design: line(1000), idea: z.string().regex(/^[\w-]{0,64}$/),
  pictures: z.array(z.string().regex(UUID)).max(20), pictureConsent: z.boolean(),
  name: line(80), phone: line(20), email: line(120), notes: line(1000), guardian: z.boolean(), consent: z.boolean(), updates: z.boolean(),
}) satisfies z.ZodType<BookingDraft>;

/** Checks everything and returns a tidy record. Whether the time is free is checked when it is saved. */
export function readBooking(input: unknown) {
  const parsed = shape.safeParse(input);
  if (!parsed.success) return { ok: false as const, errors: { form: "Some answers could not be read." } as Errors };
  const d = parsed.data;
  const errors = Object.assign({}, ...parts.map((_, i) => checkPart(i, d))) as Errors;
  if (Object.keys(errors).length) return { ok: false as const, errors };
  const text = (value: string) => value.trim() || null;
  const visit = d.visit as VisitType;
  return {
    ok: true as const,
    booking: {
      customer: { name: d.name.trim(), phone: `+91${indianMobile(d.phone)}`, email: d.email.trim().toLowerCase() },
      garment: { type: d.garment as GarmentChoice, other: d.garment === "other" ? text(d.garmentOther) : null, wearer: d.wearer as keyof typeof wearers },
      design: { notes: text(d.design) },
      instructions: text(d.notes),
      visit: { type: visit, date: d.date, time: d.time },
      address: visit === "home" ? { line1: d.line1.trim(), line2: d.line2.trim(), city: d.city.trim(), pincode: d.pincode.replace(/\s/g, "") } : null,
      consent: { privacy: true, guardian: d.wearer === "girl" ? true : null, pictures: d.pictures.length ? true : null, whatsapp: d.updates },
    },
    idea: d.idea || null,
    pictures: d.pictures,
  };
}
export type Booking = Extract<ReturnType<typeof readBooking>, { ok: true }>["booking"];

const id = z.string().regex(/^[\w-]{1,64}$/);
const when = { date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a day."), time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a time.") };
/** What a customer can say about an appointment that is still open. */
export const visitAnswer = z.discriminatedUnion("answer", [
  z.strictObject({ appointment: id, answer: z.literal("accept") }),
  z.strictObject({ appointment: id, answer: z.literal("move"), ...when }),
  z.strictObject({ appointment: id, answer: z.literal("cancel") }),
]);
export type VisitAnswer = z.output<typeof visitAnswer>;

/** A question from the contact page. */
export const questionShape = z.strictObject({
  id: z.string().regex(UUID),
  name: z.string().trim().max(80).min(2, "Enter your name.").refine((v) => !/:\/\/|www\./i.test(v), "Enter your name without a link."),
  phone: z.string().max(20).refine((v) => !v.trim() || indianMobile(v), "Enter a 10-digit Indian mobile number, or leave it empty.").transform((v) => (indianMobile(v) ? `+91${indianMobile(v)}` : null)),
  email: z.string().trim().max(120).pipe(z.email("Enter your email address, so that we can answer.")).transform((v) => v.toLowerCase()),
  text: z.string().trim().max(1500, "Use at most 1,500 characters.").min(5, "Write your question."),
  consent: z.literal(true, "We need your consent to use these details."),
  /** A hidden field that people never see. */
  company: z.literal(""),
});
export type Question = z.output<typeof questionShape>;
