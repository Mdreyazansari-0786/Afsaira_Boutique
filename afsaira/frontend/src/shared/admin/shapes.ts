// Made by `npm run share` in the backend. Change it there: src/shared/admin/shapes.ts
import { z } from "@/shared/zod";
import { garments, type GarmentId } from "@/shared/content/garments";
import { galleryCategoryIds } from "@/shared/content/gallery-occasions";
import { checkDate, todayInIndia } from "@/shared/enquiry/schema";
import { deliveryMethods, paymentMethods, qualityChecks, reworkStages, stageIds, type OrderStage, type QualityCheck } from "@/shared/orders/stages";
import { categoryId, categoryWords, settingShapes } from "@/shared/settings";
import { colourId, views, type View } from "@/shared/shop/product";
import { areaIds, type Area } from "./areas";

/** Everything staff can send. Forms send plain text; it is checked and converted here, on the server. */

const keys = <T extends object>(options: T, message = "Choose one.") => z.enum(Object.keys(options) as [Extract<keyof T, string>], message);
const id = z.string().regex(/^[\w-]{1,64}$/);
const uuid = z.uuid();
const text = (max: number, min = 0, message = "Fill this in.") => z.string().trim().max(max, `Use at most ${max} characters.`).min(min, message);
const optionalText = (max: number) => text(max).transform((value) => value || null);

/** Whole rupees, typed as 9500, 9,500 or ₹9,500. */
const rupees = (min: number, message = "Enter whole rupees, such as 9500.") =>
  z
    .string()
    .max(20)
    .transform((value) => value.replace(/[\s,₹]/g, ""))
    .pipe(z.string().regex(/^\d{1,8}$/, message))
    .transform(Number)
    .pipe(z.number().min(min, message).max(10_000_000, "This amount is too large."));

/** A size typed as 12, 12.5 or 12,5. */
const measure = (min: number, max: number, unit: string) =>
  z.string().trim().max(8).transform((value) => Number(value.replace(",", ".") || "x")).pipe(z.number(`Enter ${min} to ${max} ${unit}.`).min(min, `Enter ${min} to ${max} ${unit}.`).max(max, `Enter ${min} to ${max} ${unit}.`));

const futureDay = z.string().max(10).superRefine((value, ctx) => checkDate(value, "date", (_, message) => ctx.addIssue({ code: "custom", message })));
const pastDay = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date.")
  .refine((value) => !Number.isNaN(Date.parse(value)) && value >= "2020-01-01", "Choose a date.")
  .refine((value) => value <= todayInIndia(), "This day has not come yet.");

const clockTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a time.");

const areaList = z.array(z.enum(areaIds as [Area])).max(areaIds.length).transform((list) => [...new Set(list)]);

export const galleryDetails = z.strictObject({
  caption: text(90, 3, "Describe the picture in a few words."),
  occasion: z.enum(galleryCategoryIds, "Choose one."),
});

const orNoPrice = z.union([z.literal("").transform(() => null), rupees(1)]);
export const productDetails = z
  .strictObject({
    name: text(60, 3, "Give it a name."),
    text: text(200, 5, "Describe it in a sentence."),
    description: optionalText(2000), fabric: optionalText(500), care: optionalText(500),
    categories: z.array(categoryId).min(1, "Choose at least one.").max(20).transform((list) => [...new Set(list)]),
    garment: z.enum(Object.keys(garments) as [GarmentId], "Choose one."),
    price: orNoPrice, salePrice: orNoPrice,
    sizes: z.array(text(20, 1).refine((size) => !size.includes("|"), "Leave out the | sign.")).max(15).transform((list) => [...new Set(list)]),
    colours: z.array(z.strictObject({ name: text(30, 2, "Name the colour."), swatch: z.string().regex(/^#[0-9a-f]{6}$/i, "Choose a colour.") })).max(12),
    featured: z.boolean(), isNew: z.boolean(),
  })
  .transform((value, ctx) => {
    if (value.salePrice !== null && (value.price === null || value.salePrice >= value.price)) ctx.addIssue({ code: "custom", path: ["salePrice"], message: "A sale price has to be lower than the price." });
    const colours = value.colours.map((colour) => ({ id: colourId(colour.name), ...colour }));
    if (new Set(colours.map((c) => c.id)).size !== colours.length) ctx.addIssue({ code: "custom", path: ["colours"], message: "Two colours have the same name." });
    if (colours.length && !value.sizes.length) ctx.addIssue({ code: "custom", path: ["sizes"], message: "Add at least one size, such as Free size." });
    return { ...value, colours };
  });

const pieces = z.coerce.number<string | number>("Enter a number.").int("Enter a whole number.").min(0, "Enter 0 or more.").max(9999, "Enter at most 9999.");
const permission = z.literal(true, "Please confirm this first.");
const pictureWords = { view: z.enum(Object.keys(views) as [View], "Choose one."), colour: optionalText(40), alt: optionalText(120) };
/** The words that come with one uploaded picture. */
export const showcaseUpload = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("gallery"), id: uuid, permission, details: galleryDetails }),
  z.strictObject({ kind: z.literal("picture"), id: uuid, permission, product: id, details: z.strictObject(pictureWords) }),
  z.strictObject({ kind: z.literal("poster"), id: uuid, permission, details: z.strictObject({}) }),
]);

export const MOST_PICTURES = 12;
/** A new product. Its files come along in the same order as `pictures`. */
export const newProduct = z.strictObject({
  id: uuid, published: z.boolean(), details: productDetails,
  /** AFSAIRA made the piece and may show the pictures. A trial piece has a sample photograph instead. */
  permission: z.boolean(), trial: z.boolean().default(false),
  /** Pieces for each size and colour, by their key, such as "M|" or "M|red". */
  stock: z.record(z.string().max(64), pieces),
  pictures: z.array(z.strictObject({ id: uuid, ...pictureWords })).min(1, "Add at least one picture.").max(MOST_PICTURES, `A product can have ${MOST_PICTURES} pictures.`),
}).refine((value) => value.trial !== value.permission, { path: ["permission"], message: "Please confirm this first." })
  .refine((value) => !value.published || value.details.price !== null, { path: ["details", "price"], message: "Set a price before you publish it." });

const order = z.array(id).min(1).max(200).refine((list) => new Set(list).size === list.length, "The order holds something twice.");
const kind = z.enum(["gallery", "products"]);

export const categoryAdd = z.strictObject(categoryWords);
export const categoryEdit = z.strictObject({ category: categoryId, ...categoryWords });
export const categoryOrder = z.strictObject({ order: z.array(categoryId).min(1).max(40) });

export const actionShapes = {
  "enquiry.status": z.strictObject({ enquiry: id, to: z.enum(["in-review", "closed"]) }),
  "enquiry.ask": z.strictObject({ enquiry: id, question: text(1000, 5, "Write your question.") }),
  "enquiry.answer": z.strictObject({ enquiry: id, question: id, answer: text(1000, 1, "Write down what they said.") }),
  "enquiry.note": z.strictObject({ enquiry: id, note: optionalText(2000) }),
  "enquiry.no-whatsapp": z.strictObject({ enquiry: id }),
  /** Kept exactly as typed. It is checked when it is sent. */
  "quotation.draft": z.strictObject({
    enquiry: id,
    /** When the draft on the screen was saved, if there was one. */
    seen: z.string().max(30).nullable(),
    items: z.array(z.strictObject({ label: z.string().max(120), amount: z.string().max(20) })).min(1).max(20),
    advance: z.string().max(20),
    expectedBy: z.string().max(10),
    validUntil: z.string().max(10),
    message: z.string().max(1000),
  }),
  "quotation.discard": z.strictObject({ enquiry: id }),
  "quotation.send": z
    .strictObject({
      enquiry: id,
      /** The quotation on the screen when this one was written, if any. */
      replaces: id.nullable(),
      items: z.array(z.strictObject({ label: text(120, 2, "Say what this is for."), amount: rupees(0) })).min(1, "Add at least one line.").max(20),
      advance: rupees(0, "Enter whole rupees, or 0 if none is needed."),
      expectedBy: futureDay,
      validUntil: futureDay,
      message: optionalText(1000),
    })
    .transform((value, ctx) => {
      const total = value.items.reduce((sum, item) => sum + item.amount, 0);
      if (total < 1 || total > 10_000_000) ctx.addIssue({ code: "custom", path: ["form"], message: "The total must be more than zero." });
      if (value.advance > total) ctx.addIssue({ code: "custom", path: ["advance"], message: "The advance is more than the total." });
      return { ...value, total };
    }),
  "quotation.usual": z.strictObject({
    advancePercent: z.union([z.literal("").transform(() => null), z.string().regex(/^(\d{1,2}|100)$/, "Enter 0 to 100.").transform(Number)]),
    validDays: z.string().regex(/^[1-9]\d?$/, "Enter 1 to 99 days.").transform(Number),
  }),
  "appointment.confirm": z.strictObject({ appointment: id, date: futureDay, time: clockTime }),
  "appointment.propose": z.strictObject({ appointment: id, date: futureDay, time: clockTime, note: optionalText(300) }),
  "appointment.finish": z.strictObject({ appointment: id, to: z.enum(["completed", "cancelled"]) }),
  "order.stage": z.strictObject({
    order: id,
    from: z.string().max(30),
    to: z.enum(stageIds as [OrderStage]),
  }),
  "order.quality": z
    .strictObject({
      order: id,
      result: z.enum(["pass", "again"]),
      checks: z.strictObject(Object.fromEntries(Object.keys(qualityChecks).map((key) => [key, z.boolean()])) as Record<QualityCheck, z.ZodBoolean>),
      note: optionalText(500),
      backTo: z.union([z.literal("").transform(() => null), z.enum(reworkStages)]),
    })
    .superRefine((value, ctx) => {
      if (value.result === "pass") {
        for (const [key, right] of Object.entries(value.checks)) if (!right) ctx.addIssue({ code: "custom", path: ["checks", key], message: "Tick this once it is right." });
        return;
      }
      if (!value.note) ctx.addIssue({ code: "custom", path: ["note"], message: "Say what has to be done again." });
      if (!value.backTo) ctx.addIssue({ code: "custom", path: ["backTo"], message: "Choose one." });
    }),
  "order.release": z.strictObject({ order: id, reason: text(300, 3, "Say why, for your own records.") }),
  "order.dispatch": z
    .strictObject({ order: id, method: keys(deliveryMethods), courier: optionalText(60), tracking: optionalText(60) })
    .refine((value) => value.method !== "courier" || value.courier, { path: ["courier"], message: "Enter the courier's name." }),
  "order.date": z.strictObject({ order: id, expectedBy: futureDay }),
  "order.note": z.strictObject({ order: id, note: optionalText(2000) }),
  "order.cancel": z.strictObject({ order: id, reason: text(500, 3, "Say why, for your own records.") }),
  "order.waive": z.strictObject({ order: id }),
  "payment.add": z.strictObject({
    id: uuid,
    order: id,
    kind: z.enum(["received", "refund"], "Choose one."),
    amount: rupees(1),
    method: keys(paymentMethods),
    paidOn: pastDay,
    note: optionalText(200),
  }),
  "payment.void": z.strictObject({ payment: id, reason: text(200, 3, "Say what was wrong.") }),
  "payment.check": z.strictObject({ payment: id }),
  "parcel.quote": z.strictObject({
    order: id,
    weight: measure(0.1, 30, "kg"),
    length: measure(1, 150, "cm"),
    breadth: measure(1, 150, "cm"),
    height: measure(1, 150, "cm"),
    ewaybill: z.union([z.literal("").transform(() => null), z.string().trim().regex(/^(\d{12}|\d{14})$/, "An e-way bill number has 12 or 14 digits.")]),
  }),
  /** The price is sent back so that staff never pay more than they saw. */
  "parcel.book": z.strictObject({ order: id, courier: z.number().int().positive(), rate: z.number().positive() }),
  "parcel.pickup": z.strictObject({ order: id }),
  "parcel.check": z.strictObject({ order: id }),
  "parcel.cancel": z.strictObject({ order: id }),
  "message.retry": z.strictObject({ message: id }),
  "message.drop": z.strictObject({ message: id }),
  "gallery.edit": z.strictObject({ item: id, details: galleryDetails }),
  "products.edit": z.strictObject({ item: id, details: productDetails }),
  /** `seen` is the number on the screen. If a piece was sold in the meantime, nothing is overwritten. */
  "products.stock": z.strictObject({ item: id, counts: z.record(z.string().max(64), z.strictObject({ seen: z.number().int().min(0), count: pieces })) }),
  "picture.edit": z.strictObject({ item: id, picture: id, ...pictureWords }),
  "picture.order": z.strictObject({ item: id, order }),
  "picture.remove": z.strictObject({ item: id, picture: id }),
  "showcase.order": z.strictObject({ kind, order }),
  "category.add": categoryAdd,
  "category.edit": categoryEdit,
  "category.order": categoryOrder,
  "category.remove": z.strictObject({ category: categoryId }),
  "alert.seen": z.strictObject({ alert: z.union([id, z.literal("all")]) }),
  "homepage.film": z.strictObject({ shape: z.enum(["wide", "tall"]), publicId: z.string().regex(/^afsaira\/film\/[\w-]{1,64}$/).nullable() }),
  "homepage.poster-off": z.strictObject({}),
  "settings.homepage": settingShapes.homepage.omit({ film: true, filmTall: true, poster: true }),
  "settings.gallery": settingShapes.gallery,
  "settings.booking": settingShapes.booking,
  "settings.areas": settingShapes.areas,
  "settings.store": settingShapes.store,
  "settings.shop": settingShapes.shop,
  "settings.notifications": settingShapes.notifications,
  "question.remove": z.strictObject({ question: id }),
  "question.done": z.strictObject({ question: id, done: z.boolean() }),
  "showcase.publish": z.strictObject({ kind, item: id, published: z.boolean() }),
  "showcase.first": z.strictObject({ kind, item: id }),
  "showcase.remove": z.strictObject({ kind, item: id }),
  "staff.add": z
    .strictObject({ email: z.email("Enter their email address.").max(120).toLowerCase(), role: z.enum(["owner", "staff"], "Choose one."), areas: areaList })
    .refine((value) => value.role === "owner" || value.areas.length > 0, { path: ["areas"], message: "Choose at least one." }),
  "staff.remove": z.strictObject({ uid: z.string().min(1).max(128) }),
  "privacy.erase": z.strictObject({ enquiry: id }),
  "privacy.close": z.strictObject({ customer: z.string().regex(/^[\w-]{1,128}$/) }),
} as const;

export type ActionName = keyof typeof actionShapes;
export type ActionData<N extends ActionName> = z.output<(typeof actionShapes)[N]>;
