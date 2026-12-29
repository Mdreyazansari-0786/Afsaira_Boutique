// Made by `npm run share` in the backend. Change it there: src/shared/content/categories.ts
/**
 * The shop's categories. Staff can add, rename, hide and sort them under
 * Admin > Categories; until they do, this list counts. The ids are stored with
 * each product and are part of web addresses: change the words freely, never the ids.
 */
export const categories = {
  kurtis: { name: "Kurtis", text: "Everyday tunics and embroidered kurtis, to wear your own way." },
  pants: { name: "Pants", text: "Tailored trousers that sit well under a kurta." },
  palazzos: { name: "Palazzos", text: "Wide, flowing trousers, alone or as part of a set." },
  lehenga: { name: "Lehenga", text: "Full flared skirts with their choli and dupatta." },
  "salwar-suits": { name: "Salwar Suits", text: "Kurta, salwar and dupatta, put together for you." },
  "ethnic-wear": { name: "Women’s Ethnic Wear", text: "Indian shapes for work, visits and long days." },
  festive: { name: "Festive Wear", text: "Colour and handwork for the days you dress up." },
  bridal: { name: "Bridal Wear", text: "For the wedding and every day around it." },
  girls: { name: "Girls’ Collection", text: "Festive and everyday outfits in her size." },
  "new-arrivals": { name: "New Arrivals", text: "The latest pieces from AFSAIRA." },
} as const;
export type CategoryId = keyof typeof categories;
export const categoryIds = Object.keys(categories) as CategoryId[];
export const isBuiltIn = (id: unknown): id is CategoryId => typeof id === "string" && Object.hasOwn(categories, id);

/** "New arrivals" is a mark on a product, not something staff file it under. */
export const NEW_ARRIVALS = "new-arrivals";
export type Category = { id: string; name: string; text: string; shown: boolean };
export const startingCategories: Category[] = categoryIds.map((id) => ({ id, name: categories[id].name, text: categories[id].text, shown: true }));

/** Sizes offered in the product form. Staff can also type their own. */
export const usualSizes = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "Free size"] as const;
