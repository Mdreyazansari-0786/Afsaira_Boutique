import "server-only";
import { cache } from "react";
import type { GalleryCategory } from "@/shared/content/gallery-occasions";
import { categories as builtIn, isBuiltIn, startingCategories, type Category } from "@/shared/content/categories";
import { startingSettings, type Settings } from "@/shared/settings";
import type { Product } from "@/shared/shop/product";
import { site } from "@/shared/site";
import { galleryItems, type GalleryItem } from "@/content/gallery";
import { sampleProducts } from "@/content/sample-products";
import { ask, askForAll } from "./server";

/** What every visitor sees: the words staff wrote, the shop and the gallery. */

type Public = Pick<Settings, "homepage" | "gallery" | "booking" | "areas" | "store" | "shop">;
type SiteInfo = {
  open: { bookings: boolean; accounts: boolean; payments: "off" | "test" | "live"; whatsapp: boolean; courier: boolean };
  demo: boolean; settings: Public; categories: Category[];
};
const { homepage, gallery, booking, areas, shop } = startingSettings;
const starting: SiteInfo = {
  open: { bookings: false, accounts: false, payments: "off", whatsapp: false, courier: false },
  demo: false, categories: startingCategories,
  settings: { homepage, gallery, booking, areas, shop, store: { ...site.contact, ...site.social, map: null } },
};

const read = cache(() => askForAll<SiteInfo>("/site", "site", starting));
/** Which parts are open. Throws while the server is away, so that no page claims something is closed when it only cannot tell. */
export const isOpen = async () => (await read()).open;
/** For the frame around every page. While you are developing, it also stands without the server. */
export const siteInfo = cache(() => read().catch((error: Error) => {
  if (process.env.NODE_ENV === "production") throw error;
  console.error(error.message);
  return starting;
}));
export const readSettings = async <N extends keyof Public>(name: N): Promise<Public[N]> => (await siteInfo()).settings[name];
export const shownCategories = async () => (await siteInfo()).categories;

/** A category by its address. AFSAIRA's own ten always have a page, also while they are hidden from the menus. */
export async function findCategory(id: string): Promise<Pick<Category, "id" | "name" | "text"> | null> {
  return (await shownCategories()).find((category) => category.id === id) ?? (isBuiltIn(id) ? { id, ...builtIn[id] } : null);
}

/** A product together with the names of its categories, for its card and the search. */
export type Piece = Product & { filed: string[] };
/** Samples show how the shop looks until AFSAIRA has published a piece of its own. One that is on sale as a trial leaves the samples. */
function withSamples(products: Product[]) {
  if (products.some((product) => !product.trial)) return products;
  const taken = new Set(products.map(({ name }) => name));
  return [...products, ...sampleProducts.filter(({ name }) => !taken.has(name))];
}
/** The whole shop, newest first. */
export const productsForVisitors = cache(async (): Promise<Piece[]> => {
  const [{ products }, list] = await Promise.all([askForAll<{ products: Product[] }>("/products", "products", { products: [] }), shownCategories()]);
  const name = (id: string) => list.find((category) => category.id === id)?.name ?? (isBuiltIn(id) ? builtIn[id].name : null);
  return withSamples(products).map((product) => ({ ...product, filed: product.categories.flatMap((id) => name(id) ?? []) }));
});

type OwnPicture = { id: string; picture: { src: string; width: number; height: number }; caption: string; occasion: GalleryCategory };
/** Own pictures first. Samples make way one by one, and are gone once there are enough. */
export async function galleryForVisitors(): Promise<GalleryItem[]> {
  const { pictures } = await askForAll<{ pictures: OwnPicture[] }>("/gallery", "gallery", { pictures: [] });
  return [
    ...pictures.map(({ id, picture, caption, occasion }) => ({ id, image: picture, caption, occasion, placeholder: false })),
    ...galleryItems.slice(0, Math.max(0, galleryItems.length - pictures.length)),
  ];
}

/** The design somebody chose in the gallery or the shop before they opened the booking form. */
export async function showIdea(id: string) {
  if (!/^[\w-]{1,80}$/.test(id)) return null;
  const sample = galleryItems.find((item) => item.id === id);
  if (sample) return { id, caption: sample.caption, picture: sample.image };
  const product = (await productsForVisitors()).find((item) => item.id === id);
  if (product) return { id, caption: product.name, picture: product.pictures[0] };
  const { idea } = (await ask<{ idea: { id: string; caption: string; src: string | null } | null }>(`/ideas/${id}`)) ?? {};
  return idea?.src ? { id, caption: idea.caption, picture: { src: idea.src, width: 900, height: 1200 } } : null;
}
