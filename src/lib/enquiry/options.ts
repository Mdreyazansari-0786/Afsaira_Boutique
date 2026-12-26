import { garments, type GarmentId } from "@/content/garments";

/**
 * Every choice in the custom stitching form. The ids are stored with each
 * enquiry, so change the labels freely but never rename an id.
 */
export const garmentChoices = [...(Object.keys(garments) as GarmentId[]), "other"] as const;
export type GarmentChoice = GarmentId | "other";
export const garmentLabel = (id: string) => (Object.hasOwn(garments, id) ? garments[id as GarmentId].name : "Something else");

export const wearers = { woman: "A woman", girl: "A girl under 18" } as const;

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
  online: { label: "I will measure at home", text: "We show you what to measure for your garment." },
  appointment: { label: "Measure me in person", text: "Suggest a day. We contact you to confirm it." },
} as const;

export const dayTimes = { morning: "Morning", afternoon: "Afternoon", evening: "Evening" } as const;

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

/** Limits are deliberately wide: they catch slips such as 340 for 34, for women and girls alike. */
type Measure = { label: string; hint: string; min: number; max: number };

export const measures = {
  bust: { label: "Bust", hint: "Around the fullest part, tape level", min: 16, max: 70 },
  underbust: { label: "Under bust", hint: "Around the ribs, just below the bust", min: 15, max: 62 },
  waist: { label: "Waist", hint: "Around the narrowest part", min: 14, max: 66 },
  hip: { label: "Hip", hint: "Around the fullest part", min: 16, max: 76 },
  shoulder: { label: "Shoulder", hint: "Across the back, bone to bone", min: 7, max: 26 },
  sleeve: { label: "Sleeve length", hint: "Shoulder bone to where the sleeve ends", min: 1, max: 32 },
  upperArm: { label: "Upper arm", hint: "Around the fullest part", min: 5, max: 28 },
  neckFront: { label: "Front neck depth", hint: "Shoulder down to where the neckline sits", min: 1, max: 14 },
  neckBack: { label: "Back neck depth", hint: "Same, at the back", min: 1, max: 18 },
  topLength: { label: "Kurta length", hint: "Top of the shoulder to the hem", min: 12, max: 62 },
  blouseLength: { label: "Blouse length", hint: "Top of the shoulder to the hem", min: 6, max: 26 },
  gownLength: { label: "Full length", hint: "Top of the shoulder to the floor, with your shoes on", min: 18, max: 72 },
  bottomWaist: { label: "Waistband", hint: "Around, where you wear the waistband", min: 14, max: 70 },
  bottomLength: { label: "Bottom length", hint: "Waistband to the hem", min: 10, max: 52 },
  thigh: { label: "Thigh", hint: "Around the fullest part", min: 8, max: 44 },
  ankle: { label: "Bottom opening", hint: "Around the ankle, as loose as you like it", min: 5, max: 44 },
  skirtLength: { label: "Lehenga length", hint: "Waistband to the floor, with your shoes on", min: 10, max: 54 },
  height: { label: "Height", hint: "Without shoes", min: 24, max: 84 },
} as const satisfies Record<string, Measure>;

export type MeasureId = keyof typeof measures;
type MeasureSet = { need: readonly MeasureId[]; extra: readonly MeasureId[] };

/** `need` must be filled in; `extra` helps but can be left out. */
export const garmentMeasures: Record<GarmentChoice, MeasureSet> = {
  kurti: { need: ["bust", "waist", "hip", "shoulder", "sleeve", "topLength"], extra: ["upperArm", "neckFront", "neckBack"] },
  suit: {
    need: ["bust", "waist", "hip", "shoulder", "sleeve", "topLength", "bottomWaist", "bottomLength"],
    extra: ["upperArm", "neckFront", "neckBack", "thigh", "ankle"],
  },
  "salwar-suit": {
    need: ["bust", "waist", "hip", "shoulder", "sleeve", "topLength", "bottomWaist", "bottomLength"],
    extra: ["upperArm", "neckFront", "neckBack", "ankle"],
  },
  palazzo: { need: ["bottomWaist", "hip", "bottomLength"], extra: ["thigh"] },
  lehenga: {
    need: ["bust", "underbust", "waist", "shoulder", "sleeve", "blouseLength", "bottomWaist", "hip", "skirtLength"],
    extra: ["upperArm", "neckFront", "neckBack"],
  },
  blouse: {
    need: ["bust", "underbust", "waist", "shoulder", "sleeve", "upperArm", "blouseLength"],
    extra: ["neckFront", "neckBack"],
  },
  gown: { need: ["bust", "waist", "hip", "shoulder", "sleeve", "gownLength"], extra: ["upperArm", "neckFront", "neckBack"] },
  other: { need: [], extra: ["height", "bust", "waist", "hip", "shoulder"] },
};

/** Kept low enough for one request to pass through common hosting limits. */
export const pictureLimits = { count: 5, eachBytes: 800_000, types: ["image/jpeg", "image/png", "image/webp"] } as const;
