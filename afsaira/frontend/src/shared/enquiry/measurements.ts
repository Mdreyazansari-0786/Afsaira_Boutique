// Made by `npm run share` in the backend. Change it there: src/shared/enquiry/measurements.ts
/**
 * Names for measurements on enquiries sent before 28 December 2026. The website
 * no longer asks anybody for a measurement; these words only make old records readable.
 */
export const measures = {
  bust: { label: "Bust" }, underbust: { label: "Under bust" }, waist: { label: "Waist" }, hip: { label: "Hip" }, shoulder: { label: "Shoulder" }, sleeve: { label: "Sleeve length" },
  upperArm: { label: "Upper arm" }, armhole: { label: "Armhole" }, neckFront: { label: "Front neck depth" }, neckBack: { label: "Back neck depth" }, topLength: { label: "Kurta length" },
  blouseLength: { label: "Blouse length" }, gownLength: { label: "Full length" }, bottomWaist: { label: "Waistband" }, bottomLength: { label: "Bottom length" }, rise: { label: "Rise" },
  thigh: { label: "Thigh" }, ankle: { label: "Bottom opening" }, skirtLength: { label: "Lehenga length" }, height: { label: "Height" },
} as const;
export type MeasureId = keyof typeof measures;
export type MeasureValues = Partial<Record<MeasureId, number>>;
