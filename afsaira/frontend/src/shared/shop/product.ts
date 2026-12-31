// Made by `npm run share` in the backend. Change it there: src/shared/shop/product.ts
import type { GarmentId } from "@/shared/content/garments";

/** A picture from the website's own files, or one uploaded under /admin. */
export type Photograph = { src: string; width: number; height: number; blurDataURL?: string };

/** What the shop knows about a product. The same shape for the browser and the server. */

export const views = { front: "Front", back: "Back", detail: "Detail", other: "Another view" } as const;
export type View = keyof typeof views;

export type ProductPicture = Photograph & {
  view: View; alt?: string; position?: string;
  /** Shown when this colour is chosen. Null: shown for every colour. */
  colour: string | null;
};
/** What the colour field in the product form begins with. */
export const firstSwatch = "#8a1c32";
/** A colour is known by its name, so that the same name always finds the same stock. */
export const colourId = (name: string) => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "colour";
export type Colour = { id: string; name: string; swatch: string };

export type Product = {
  id: string; slug: string; name: string;
  /** One line for lists. */
  text: string;
  description: string | null; fabric: string | null; care: string | null;
  /** Ids from the list that staff keep under Categories. */
  categories: string[]; garment: GarmentId;
  pictures: [ProductPicture, ...ProductPicture[]];
  /** Whole rupees. Null while AFSAIRA has not set a price. */
  price: number | null; salePrice: number | null;
  sizes: string[]; colours: Colour[];
  /** Pieces left for each size and colour. A pair that is not listed is not offered. */
  stock: Record<string, number>;
  featured: boolean; isNew: boolean;
  /** A stand-in photograph. It can be looked at, never bought. */
  sample: boolean;
  /** Put on sale only to try the shop, with a sample photograph. It can be ordered like any other. */
  trial: boolean;
};

/** The key of one size in one colour. Products without colours leave the second part empty. */
export const variantKey = (size: string, colour: string | null) => `${size}|${colour ?? ""}`;
export const MOST_OF_ONE = 5;

export const priceNow = (product: Pick<Product, "price" | "salePrice">) => product.salePrice ?? product.price;
export const piecesLeft = (product: Product, size: string, colour: string | null) => product.stock[variantKey(size, colour)] ?? 0;
export const inStock = (product: Product) => Object.values(product.stock).some((count) => count > 0);

export type Availability = "in-stock" | "sold-out" | "made-to-order" | "sample";
/** A piece without a price or without sizes cannot be bought, but AFSAIRA can be asked to make one. */
export function availability(product: Product): Availability {
  if (product.sample) return "sample";
  if (priceNow(product) === null || !Object.keys(product.stock).length) return "made-to-order";
  return inStock(product) ? "in-stock" : "sold-out";
}
export const availabilityWords: Record<Availability, string> = { "in-stock": "In stock", "sold-out": "Sold out", "made-to-order": "Made to order", sample: "Sample" };

export const inCategory = (product: Product, category: string) => (category === "new-arrivals" ? product.isNew : product.categories.includes(category));
