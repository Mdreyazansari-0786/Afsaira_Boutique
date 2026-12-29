// Made by `npm run share` in the backend. Change it there: src/shared/settings.ts
import { startingCategories } from "@/shared/content/categories";
import { z } from "@/shared/zod";

/**
 * What the owner can change without touching code. Each group is one record in
 * the `settings` collection. Until it is saved, the starting values below count.
 */

const line = (max: number) => z.string().trim().max(max, `Use at most ${max} characters.`);
/** Empty is stored as null, and null can be read back. */
const orNull = <S extends z.ZodType<string>>(shape: S) => z.union([z.null(), shape.transform((value: string) => value || null)]);
const maybe = (max: number) => orNull(line(max));
const need = (max: number, min: number, message: string) => line(max).min(min, message);
const whole = (min: number, max: number, message: string) => z.coerce.number<string | number>(message).int(message).min(min, message).max(max, message);
const amount = whole(0, 1_000_000, "Enter whole rupees, or 0.");
const maybeAmount = z.union([z.literal("").transform(() => null), z.null(), whole(1, 1_000_000, "Enter whole rupees, or leave it empty.")]);
const mobile = orNull(line(20).refine((value) => !value || /^\+91[\s-]?[6-9]\d{4}[\s-]?\d{5}$/.test(value), "Write it with the country code, such as +91 98765 43210."));
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Write times as 11:00.");
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date.");

const hours = z.strictObject({
  open: z.boolean(),
  /** 0 is Sunday. */
  days: z.array(z.number().int().min(0).max(6)).max(7).transform((list) => [...new Set(list)].sort()),
  times: z.array(time).max(24).transform((list) => [...new Set(list)].sort()),
  /** How many appointments may begin at the same time. */
  atOnce: whole(1, 20, "Enter 1 to 20."),
}).refine((value) => !value.open || (value.days.length > 0 && value.times.length > 0), { path: ["times"], message: "Choose at least one day and one time, or switch this off." });

export const sectionNames = {
  categories: "Shop by category", featured: "Featured pieces", bridal: "Bridal story", craft: "How it is made", bespoke: "Custom stitching", gallery: "Design gallery", testimonials: "Customer words",
} as const;
export type SectionId = keyof typeof sectionNames;
const sectionIds = Object.keys(sectionNames) as [SectionId, ...SectionId[]];

/** Written by the server once the file is stored, never by a form. */
const picture = z.strictObject({ publicId: z.string().max(200), url: z.url().max(500), width: z.number().int().positive(), height: z.number().int().positive() }).nullable();
const film = z.strictObject({ publicId: z.string().max(200), url: z.url().max(500) }).nullable();
const link = orNull(line(200).refine((value) => !value || /^\/(?!\/)[\w\-/?=&#.]*$/.test(value), "Use an address on this website, such as /shop/bridal."));

export const categoryWords = { name: need(40, 2, "Give the category a name."), text: line(160), shown: z.boolean() };
export const categoryId = z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/);

export const settingShapes = {
  store: z.strictObject({
    phone: mobile, whatsapp: mobile,
    email: z.union([z.literal("").transform(() => null), z.null(), z.email("Check the email address.").max(120)]),
    address: maybe(300), hours: maybe(200),
    instagram: orNull(line(200).refine((value) => !value || /^https:\/\/(www\.)?instagram\.com\//.test(value), "Paste the full link, starting with https://www.instagram.com/")),
    map: orNull(line(400).refine((value) => !value || /^https:\/\/(maps\.app\.goo\.gl|(www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+)/.test(value), "Paste the link that Google Maps gives you when you share a place.")),
  }),
  shop: z.strictObject({
    /** Nobody can order until the owner has switched this on. */
    open: z.boolean(),
    cod: z.boolean(),
    /** The most that may be paid in cash at the door. Null: no limit. */
    codMost: maybeAmount,
    deliveryFee: amount,
    /** Delivery is free from this amount. Null: never. */
    freeFrom: maybeAmount,
    /** Deliver only to the service areas, or anywhere in India. */
    everywhere: z.boolean(),
  }),
  booking: z.strictObject({
    store: hours, home: hours,
    /** Hours between now and the first time that can be asked for. */
    notice: whole(0, 336, "Enter 0 to 336 hours."),
    daysAhead: whole(1, 90, "Enter 1 to 90 days."),
    closed: z.array(day).max(60).transform((list) => [...new Set(list)].sort()),
  }),
  areas: z.strictObject({
    areas: z.array(z.strictObject({
      name: need(60, 2, "Give the area a name."),
      /** The first digits of its PIN codes. */
      pins: z.array(z.string().regex(/^[1-9]\d{1,5}$/, "Write the first 2 to 6 digits of a PIN code.")).min(1, "Add at least one PIN code.").max(100),
    })).max(20),
  }),
  homepage: z.strictObject({
    eyebrow: need(60, 2, "Fill this in."), headline: need(40, 2, "Fill this in."), headlineEnd: line(40), text: need(260, 5, "Fill this in."),
    film: film, filmTall: film, poster: picture,
    banner: z.strictObject({ on: z.boolean(), text: line(120), label: line(40), href: link }).refine((value) => !value.on || value.text.length > 2, { path: ["text"], message: "Write what the banner says." }),
    sections: z.array(z.strictObject({ id: z.enum(sectionIds), on: z.boolean() })).length(sectionIds.length)
      .refine((list) => new Set(list.map((s) => s.id)).size === sectionIds.length, "Every section has to be in the list once."),
  }),
  gallery: z.strictObject({ rotate: z.boolean(), seconds: whole(3, 20, "Enter 3 to 20 seconds.") }),
  categories: z.strictObject({ list: z.array(z.strictObject({ id: categoryId, ...categoryWords })).min(1).max(40) }),
  notifications: z.strictObject({ off: z.array(z.string().max(40)).max(40) }),
} as const;

export type SettingName = keyof typeof settingShapes;
export type Settings = { [N in SettingName]: z.output<(typeof settingShapes)[N]> };

const usualTimes = ["11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00"];

/** Starting values. The admin pages say so while nothing has been saved. */
export const startingSettings: Omit<Settings, "store"> = {
  shop: { open: false, cod: false, codMost: null, deliveryFee: 0, freeFrom: null, everywhere: false },
  booking: {
    store: { open: true, days: [1, 2, 3, 4, 5, 6], times: usualTimes, atOnce: 1 },
    home: { open: true, days: [1, 2, 3, 4, 5, 6], times: ["11:00", "13:00", "15:00", "17:00"], atOnce: 1 },
    notice: 24, daysAhead: 30, closed: [],
  },
  areas: { areas: [{ name: "Delhi NCR", pins: ["110", "121", "122", "201"] }] },
  homepage: {
    eyebrow: "The Art of Personalized Fashion", headline: "Elegance,", headlineEnd: "Tailored to You.",
    text: "Discover beautifully designed outfits, thoughtfully selected fashion and personalized stitching crafted around your style.",
    film: null, filmTall: null, poster: null,
    banner: { on: false, text: "", label: "", href: null },
    sections: sectionIds.map((id) => ({ id, on: true })),
  },
  gallery: { rotate: true, seconds: 4 },
  categories: { list: startingCategories },
  notifications: { off: [] },
};

/** The service area a PIN code lies in, if any. */
export const areaOf = (areas: Settings["areas"]["areas"], pincode: string) => areas.find(({ pins }) => pins.some((start) => pincode.startsWith(start)))?.name ?? null;
