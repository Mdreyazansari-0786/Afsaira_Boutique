// Made by `npm run share` in the backend. Change it there: src/shared/content/gallery-occasions.ts
/** The gallery's categories. The ids are stored with each picture: change the words freely, never the ids. */
export const galleryCategories = {
  Kurtis: "Kurtis", Suits: "Suits", Lehenga: "Lehenga", Palazzo: "Palazzo", Festive: "Festive", Bridal: "Bridal", Girls: "Girls’ Wear",
} as const;
export type GalleryCategory = keyof typeof galleryCategories;
export const galleryCategoryIds = Object.keys(galleryCategories) as GalleryCategory[];
/** Pictures filed under the earlier "Everyday" are shown with the kurtis until staff choose. */
export const galleryCategory = (id: unknown): GalleryCategory => (typeof id === "string" && Object.hasOwn(galleryCategories, id) ? (id as GalleryCategory) : "Kurtis");

/** What to choose in the booking form when somebody likes a picture. */
export const garmentFor: Record<GalleryCategory, string> = { Kurtis: "kurti", Suits: "suit", Lehenga: "lehenga", Palazzo: "palazzo", Festive: "", Bridal: "lehenga", Girls: "" };
