import type { CategoryId } from "@/content/categories";
import type { GarmentId } from "@/content/garments";
import type { Photograph } from "@/content/gallery";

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
export type Colour = { id: string; name: string; swatch: string };

export type Product = {
  id: string; slug: string; name: string;
  /** One line for lists. */
  text: string;
  description: string | null; fabric: string | null; care: string | null;
  categories: CategoryId[]; garment: GarmentId;
  pictures: [ProductPicture, ...ProductPicture[]];
  /** Whole rupees. Null while AFSAIRA has not set a price. */
  price: number | null; salePrice: number | null;
  sizes: string[]; colours: Colour[];
  /** Pieces left for each size and colour. A pair that is not listed is not offered. */
  stock: Record<string, number>;
  featured: boolean; isNew: boolean;
  /** A stand-in photograph. It can be looked at, never bought. */
  sample: boolean;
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

export const inCategory = (product: Product, category: CategoryId) => (category === "new-arrivals" ? product.isNew : product.categories.includes(category));

export const rupees = (amount: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 }).format(amount);
