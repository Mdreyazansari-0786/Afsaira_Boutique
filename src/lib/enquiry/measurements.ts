import { z } from "@/lib/zod";
import type { GarmentChoice, Unit } from "./options";

/** In inches. Limits are deliberately wide: they catch slips such as 340 for 34, for women and girls alike. */
type Measure = { label: string; hint: string; min: number; max: number };

/** The ids are stored with each enquiry: change the words freely, never an id. */
export const measures = {
  bust: { label: "Bust", hint: "Around the fullest part, tape level", min: 16, max: 70 },
  underbust: { label: "Under bust", hint: "Around the ribs, just below the bust", min: 15, max: 62 },
  waist: { label: "Waist", hint: "Around the narrowest part", min: 14, max: 66 },
  hip: { label: "Hip", hint: "Around the fullest part", min: 16, max: 76 },
  shoulder: { label: "Shoulder", hint: "Across the back, bone to bone", min: 7, max: 26 },
  sleeve: { label: "Sleeve length", hint: "Shoulder bone to where the sleeve ends", min: 1, max: 32 },
  upperArm: { label: "Upper arm", hint: "Around the fullest part", min: 5, max: 28 },
  armhole: { label: "Armhole", hint: "Around the shoulder joint, under the arm", min: 7, max: 34 },
  neckFront: { label: "Front neck depth", hint: "Shoulder down to where the neckline sits", min: 1, max: 14 },
  neckBack: { label: "Back neck depth", hint: "Same, at the back", min: 1, max: 18 },
  topLength: { label: "Kurta length", hint: "Top of the shoulder to the hem", min: 12, max: 62 },
  blouseLength: { label: "Blouse length", hint: "Top of the shoulder to the hem", min: 6, max: 26 },
  gownLength: { label: "Full length", hint: "Top of the shoulder to the floor, with your shoes on", min: 18, max: 72 },
  bottomWaist: { label: "Waistband", hint: "Around, where you wear the waistband", min: 14, max: 70 },
  bottomLength: { label: "Bottom length", hint: "Waistband to the hem", min: 10, max: 52 },
  rise: { label: "Rise", hint: "Front waistband to back, between the legs", min: 12, max: 50 },
  thigh: { label: "Thigh", hint: "Around the fullest part", min: 8, max: 44 },
  ankle: { label: "Bottom opening", hint: "Around the ankle, as loose as you like it", min: 5, max: 44 },
  skirtLength: { label: "Lehenga length", hint: "Waistband to the floor, with your shoes on", min: 10, max: 54 },
  height: { label: "Height", hint: "Without shoes", min: 24, max: 84 },
} as const satisfies Record<string, Measure>;
export type MeasureId = keyof typeof measures;
export type MeasureValues = Partial<Record<MeasureId, number>>;

export function parseMeasure(value: string) {
  const clean = value.trim().replace(",", ".");
  return /^\d{1,3}(\.\d{1,2})?$/.test(clean) ? Number(clean) : null;
}

/** One measurement as typed, turned into a number within its limits. */
function measureField(id: MeasureId, unit: Unit, needed: boolean) {
  const perInch = unit === "cm" ? 2.54 : 1;
  const [min, max] = [measures[id].min * perInch, measures[id].max * perInch];
  return z.string().default("").transform((typed, ctx) => {
    const fail = (message: string) => (ctx.addIssue({ code: "custom", message }), z.NEVER);
    if (!typed.trim()) return needed ? fail("Needed for this garment.") : undefined;
    const value = parseMeasure(typed);
    if (value === null) return fail("Use a number, such as 34 or 34.5.");
    if (value < min || value > max) return fail(`Please check this. We expect ${Math.floor(min)} to ${Math.ceil(max)} ${unit === "cm" ? "cm" : "inches"}.`);
    return value;
  });
}

/** `parts` are shown in groups and must be filled in; `extra` helps but can be left out. */
type Fields = { parts: { title?: string; fields: MeasureId[] }[]; extra: MeasureId[] };

function garmentSchema({ parts, extra }: Fields) {
  const need = parts.flatMap((part) => part.fields);
  const inUnit = (unit: Unit) =>
    z.object(Object.fromEntries([...need.map((id) => [id, measureField(id, unit, true)]), ...extra.map((id) => [id, measureField(id, unit, false)])]));
  // Anything typed for another garment is dropped by the schema
  return { parts, need, extra, all: [...need, ...extra], schema: { in: inUnit("in"), cm: inUnit("cm") } };
}

const neckline = ["neckFront", "neckBack"] as const satisfies MeasureId[];
const kurta = ["bust", "waist", "hip", "shoulder", "sleeve", "topLength"] as const satisfies MeasureId[];

/** Each garment has a schema of its own. Only its fields are shown, checked and saved. */
export const measurementSchemas = {
  blouse: garmentSchema({
    parts: [{ fields: ["bust", "underbust", "waist", "shoulder", "sleeve", "upperArm", "blouseLength"] }],
    extra: ["armhole", ...neckline],
  }),
  kurti: garmentSchema({ parts: [{ fields: [...kurta] }], extra: ["upperArm", "armhole", ...neckline] }),
  suit: garmentSchema({
    parts: [{ title: "The kurta", fields: [...kurta] }, { title: "The trousers", fields: ["bottomWaist", "bottomLength"] }],
    extra: ["upperArm", "armhole", ...neckline, "rise", "thigh", "ankle"],
  }),
  "salwar-suit": garmentSchema({
    parts: [{ title: "The kurta", fields: [...kurta] }, { title: "The salwar", fields: ["bottomWaist", "bottomLength"] }],
    extra: ["upperArm", "armhole", ...neckline, "rise", "ankle"],
  }),
  salwar: garmentSchema({ parts: [{ fields: ["bottomWaist", "hip", "bottomLength", "ankle"] }], extra: ["rise", "thigh"] }),
  palazzo: garmentSchema({ parts: [{ fields: ["bottomWaist", "hip", "bottomLength"] }], extra: ["rise", "thigh"] }),
  lehenga: garmentSchema({
    parts: [
      { title: "The blouse", fields: ["bust", "underbust", "waist", "shoulder", "sleeve", "blouseLength"] },
      { title: "The skirt", fields: ["bottomWaist", "hip", "skirtLength"] },
    ],
    extra: ["upperArm", "armhole", ...neckline],
  }),
  gown: garmentSchema({
    parts: [{ fields: ["bust", "waist", "hip", "shoulder", "sleeve", "gownLength"] }],
    extra: ["underbust", "upperArm", "armhole", ...neckline],
  }),
  other: garmentSchema({ parts: [], extra: ["height", "bust", "waist", "hip", "shoulder"] }),
} satisfies Record<GarmentChoice, ReturnType<typeof garmentSchema>>;

/** The schema for a stored or typed garment id. One we do not know counts as "Something else". */
export const measurementsOf = (garment: string) =>
  measurementSchemas[Object.hasOwn(measurementSchemas, garment) ? (garment as GarmentChoice) : "other"];

/** Checks what was typed against the garment's own schema. */
export function readMeasurements(garment: string, unit: Unit, typed: Partial<Record<string, string>>) {
  const result = measurementsOf(garment).schema[unit].safeParse(typed);
  if (!result.success) return { errors: result.error.issues.map((issue) => [String(issue.path[0]), issue.message] as const) };
  return { values: Object.fromEntries(Object.entries(result.data).filter(([, value]) => value !== undefined)) as MeasureValues };
}
