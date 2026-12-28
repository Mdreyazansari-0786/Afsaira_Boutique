import { z } from "@/lib/zod";
import { dayTimes } from "@/lib/enquiry/options";
import { checkDate, indianMobile } from "@/lib/enquiry/schema";
import { appointmentPurposes } from "./stages";

/** Checks shared by the browser and the server. Only the server's check counts. */

const rupees = z.int().min(0).max(10_000_000);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/**
 * A quotation as staff save it. All amounts are whole rupees. One that does not
 * add up is never shown to a customer.
 */
export const quotationShape = z
  .object({
    number: z.int().min(1),
    status: z.enum(["sent", "approved", "changes-requested", "declined", "replaced"]),
    items: z.array(z.object({ label: z.string().min(1).max(120), amount: rupees })).min(1).max(20),
    total: rupees.min(1),
    /** To be paid before work begins. 0 when none is needed. */
    advance: rupees,
    expectedBy: day,
    validUntil: day,
    message: z.string().max(1000).nullable(),
  })
  .refine((q) => q.items.reduce((sum, item) => sum + item.amount, 0) === q.total, "Items do not add up to the total")
  .refine((q) => q.advance <= q.total, "Advance is more than the total");
export type Quotation = z.infer<typeof quotationShape>;

const text = (max: number, min = 0, message = "") => z.string().trim().max(max, `Use at most ${max} characters.`).min(min, message);
const mobile = z
  .string()
  .max(20, "Enter a 10-digit Indian mobile number.")
  .transform((value, ctx) => {
    const digits = indianMobile(value);
    if (digits) return `+91${digits}`;
    ctx.addIssue({ code: "custom", message: "Enter a 10-digit Indian mobile number." });
    return z.NEVER;
  });

export const addressShape = z.strictObject({
  name: text(80, 2, "Enter the name for the parcel."),
  phone: mobile,
  line1: text(120, 4, "Enter the house number and street."),
  line2: text(120),
  city: text(60, 2, "Enter the city or town."),
  state: text(60, 2, "Enter the state."),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "A PIN code has 6 digits."),
});
export type Address = z.infer<typeof addressShape>;

const id = z.string().regex(/^[\w-]{1,64}$/);

export const answerShape = z.discriminatedUnion("answer", [
  z.strictObject({
    answer: z.literal("approve"),
    enquiry: id,
    quotation: id,
    /** The price the customer was looking at, so nobody approves one they did not see. */
    total: rupees,
    address: addressShape,
    agreed: z.literal(true, "Please confirm that you agree."),
  }),
  z.strictObject({
    answer: z.literal("changes"),
    enquiry: id,
    quotation: id,
    note: text(1000, 5, "Tell us what you would like changed."),
  }),
  z.strictObject({ answer: z.literal("decline"), enquiry: id, quotation: id, note: text(1000) }),
]);
export type Answer = z.infer<typeof answerShape>;

/** The customer's answer to something we asked about an enquiry. */
export const replyShape = z.strictObject({ enquiry: id, question: id, answer: text(1000, 1, "Write your answer.") });
export type Reply = z.infer<typeof replyShape>;

export const profileShape = z.strictObject({
  name: text(80, 2, "Enter your name."),
  phone: z.union([z.literal("").transform(() => null), mobile]),
  /** Sent only by someone whose registration was cut off before their consent was saved. */
  agreed: z.literal(true).optional(),
});

/**
 * The seven characters of a reference, typed in any common way. "AF" in front is
 * dropped only when seven more follow, because the seven can begin with AF too.
 */
export const referenceCode = (typed: string) => typed.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^AF(?=.{7}$)/, "");

export const lookupShape = z.strictObject({
  reference: z
    .string()
    .max(20)
    .transform(referenceCode)
    .pipe(z.string().regex(/^[2-9A-Z]{7}$/, "A reference looks like AF-2K7MNPQ."))
    .transform((value) => `AF-${value}`),
  phone: mobile,
});

export const appointmentShape = z
  .strictObject({
    purpose: z.enum(Object.keys(appointmentPurposes) as [keyof typeof appointmentPurposes], "Choose what it is for."),
    date: z.string().max(10).superRefine((date, ctx) => checkDate(date, "date", (_, message) => ctx.addIssue({ code: "custom", message }))),
    time: z.enum(Object.keys(dayTimes) as [keyof typeof dayTimes], "Choose a time of day."),
    /** Where the customer is. Needed to measure someone in person. */
    where: text(200),
    phone: mobile,
    note: text(500),
  })
  .refine((value) => value.purpose !== "measurement" || value.where.length >= 4, {
    path: ["where"], error: "Tell us your area and city.",
    // Said together with the other messages, not only once they are gone
    when: ({ value }) => typeof (value as { where?: unknown } | null)?.where === "string",
  });

/** Messages by field name, the first one for each. */
export function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) errors[issue.path.join(".") || "form"] ??= issue.message;
  return errors;
}
