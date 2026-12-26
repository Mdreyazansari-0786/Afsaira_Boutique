export const occasions = ["Everyday", "Festive", "Bridal", "Girls"] as const;
export type Occasion = (typeof occasions)[number];
