// Made by `npm run share` in the backend. Change it there: src/shared/content/garments.ts
/** Every garment AFSAIRA stitches. The ids are permanent: they are stored with each booking and product. */
export const garments = {
  kurti: { name: "Kurti", text: "A tunic to wear over trousers, leggings or a skirt." },
  suit: { name: "Suit", text: "A kurta with straight trousers, with or without a dupatta." },
  "salwar-suit": { name: "Salwar suit", text: "A kurta with full, gathered salwar and a dupatta." },
  salwar: { name: "Salwar", text: "Gathered trousers to wear with a kurti you already have." },
  pants: { name: "Pants", text: "Tailored trousers, straight or tapered, to wear under a kurta." },
  palazzo: { name: "Palazzo", text: "Wide, flowing trousers, alone or as part of a set." },
  lehenga: { name: "Lehenga", text: "A full flared skirt with a fitted choli." },
  blouse: { name: "Blouse", text: "Fitted to sit well under a saree or with a lehenga." },
  gown: { name: "Gown", text: "Floor length and fitted through the bodice." },
} as const;

export type GarmentId = keyof typeof garments;
