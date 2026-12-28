import "server-only";
import { FieldValue, Timestamp, type DocumentSnapshot, type Transaction } from "firebase-admin/firestore";
import { revalidatePath } from "next/cache";
import { cache } from "react";
import type { CategoryId } from "@/content/categories";
import { galleryItems, type GalleryItem } from "@/content/gallery";
import { galleryCategory } from "@/content/gallery-occasions";
import type { GarmentId } from "@/content/garments";
import { sampleProducts } from "@/content/sample-products";
import type { ActionData } from "@/lib/admin/shapes";
import type { z } from "@/lib/zod";
import type { showcaseUpload } from "@/lib/admin/shapes";
import { variantKey, type Colour, type Product, type View } from "@/lib/shop/product";
import { record } from "./activity";
import type { Staff } from "./admin/staff";
import { removeWebsitePicture, storeWebsitePicture } from "./pictures";
import { database, firebaseIsSetUp } from "./services";

/** AFSAIRA's own pictures: the design gallery and the shop. Managed under /admin. */

type Kind = "gallery" | "products";
type StoredPicture = { publicId: string; url: string; width: number; height: number };
export type WebsitePicture = { src: string; width: number; height: number };

const from = (kind: Kind) => database().collection(kind);
const show = ({ url, width, height }: StoredPicture): WebsitePicture => ({ src: url, width, height });

const galleryRow = (doc: DocumentSnapshot) => ({
  id: doc.id, published: doc.get("published") === true, picture: show(doc.get("picture") as StoredPicture),
  caption: doc.get("caption") as string, occasion: galleryCategory(doc.get("occasion")),
});

type ProductPictureRecord = StoredPicture & { id: string; view: View; colour: string | null; alt: string | null };
/** Products made before the shop have one picture and a collection instead of categories. */
const picturesOf = (doc: DocumentSnapshot): ProductPictureRecord[] =>
  (doc.get("pictures") as ProductPictureRecord[] | undefined) ?? (doc.get("picture") ? [{ ...(doc.get("picture") as StoredPicture), id: "first", view: "front", colour: null, alt: null }] : []);
const earlierCategory: Record<GarmentId, CategoryId> = {
  kurti: "kurtis", suit: "salwar-suits", "salwar-suit": "salwar-suits", salwar: "pants", pants: "pants", palazzo: "palazzos", lehenga: "lehenga", blouse: "ethnic-wear", gown: "ethnic-wear",
};
const colourId = /^[\w-]{1,40}$/;

/** A product record in the shape the shop uses. Null when it has no picture. */
export function readProduct(doc: DocumentSnapshot): Product | null {
  const [first, ...rest] = picturesOf(doc).map(({ view, colour, alt, ...picture }) => ({ ...show(picture), view, colour, ...(alt && { alt }) }));
  if (!first) return null;
  const garment = doc.get("garment") as GarmentId;
  const text = (field: string) => (doc.get(field) as string | null | undefined) ?? null;
  return {
    id: doc.id, slug: text("slug") ?? doc.id, name: doc.get("name") as string, text: doc.get("text") as string, description: text("description"), fabric: text("fabric"), care: text("care"),
    categories: (doc.get("categories") as CategoryId[] | undefined) ?? [doc.get("collection") === "girls" ? "girls" : earlierCategory[garment]],
    garment, pictures: [first, ...rest], price: (doc.get("price") as number | null | undefined) ?? null, salePrice: (doc.get("salePrice") as number | null | undefined) ?? null,
    sizes: (doc.get("sizes") as string[] | undefined) ?? [], colours: ((doc.get("colours") as Colour[] | undefined) ?? []).filter((c) => colourId.test(c.id)),
    stock: (doc.get("stock") as Record<string, number> | undefined) ?? {}, featured: doc.get("featured") === true, isNew: doc.get("isNew") === true, sample: false,
  };
}
const productRow = (doc: DocumentSnapshot) => {
  const product = readProduct(doc);
  return product && { ...product, published: doc.get("published") === true, pictureIds: picturesOf(doc).map((p) => p.id), left: Object.values(product.stock).reduce((sum, count) => sum + count, 0) };
};
export type ProductRow = NonNullable<ReturnType<typeof productRow>>;

export const listGallery = async () => (await from("gallery").orderBy("position", "desc").limit(300).get()).docs.map(galleryRow);
export const listProducts = async () => (await from("products").orderBy("position", "desc").limit(500).get()).docs.flatMap((doc) => productRow(doc) ?? []);
export async function getProductForStaff(id: string) {
  if (!/^[\w-]{1,64}$/.test(id)) return null;
  const doc = await from("products").doc(id).get();
  return doc.exists ? productRow(doc) : null;
}

/**
 * For public pages, which are kept ready-made and rebuilt after each change. If
 * the database cannot be reached, the error makes Next.js keep the last good
 * page; only a new build falls back to the samples.
 */
async function forVisitors<T>(read: () => Promise<T[]>): Promise<T[]> {
  if (!firebaseIsSetUp()) return [];
  try {
    return await read();
  } catch (error) {
    if (process.env.NEXT_PHASE !== "phase-production-build") throw error;
    console.warn("Built without the gallery and shop: the database could not be reached.");
    return [];
  }
}

const FULL = galleryItems.length;

/** Own pictures first. Samples make way one by one, and are gone once there are twelve. */
export async function galleryForVisitors(): Promise<GalleryItem[]> {
  const own = (await forVisitors(listGallery)).filter((item) => item.published);
  return [
    ...own.map((item) => ({ id: item.id, image: item.picture, caption: item.caption, occasion: item.occasion, placeholder: false })),
    ...galleryItems.slice(0, Math.max(0, FULL - own.length)),
  ];
}

/** The whole shop, newest first. Samples show how it looks until AFSAIRA has published its first piece. */
export const productsForVisitors = cache(async (): Promise<Product[]> => {
  const own = (await forVisitors(listProducts)).filter((item) => item.published);
  return own.length ? own.map(({ published: _p, pictureIds: _i, left: _l, ...product }) => product) : sampleProducts;
});

/** The design somebody chose in the gallery or the shop before they opened the booking form. */
export async function showIdea(id: string) {
  const design = (await galleryForVisitors()).find((item) => item.id === id);
  if (design) return { id, caption: design.caption, picture: design.image, sample: design.placeholder };
  const product = (await productsForVisitors()).find((item) => item.id === id);
  return product ? { id, caption: product.name, picture: product.pictures[0], sample: product.sample } : null;
}

/** The same for keeping. A sample's address changes with every build, so only its name is kept. */
export async function findIdea(id: string): Promise<{ id: string; caption: string; src: string | null } | null> {
  const found = await showIdea(id);
  return found && { id, caption: found.caption, src: found.sample ? null : found.picture.src };
}

function rebuild(kind: Kind) {
  revalidatePath("/");
  if (kind === "gallery") return revalidatePath("/gallery");
  revalidatePath("/shop", "layout");
  revalidatePath("/wishlist");
  revalidatePath("/product/[slug]", "page");
}

const slugFor = (name: string, id: string) => `${name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "piece"}-${id.slice(0, 6)}`;

/** New pictures start hidden, so staff can check them before visitors see them. */
export async function addToShowcase(staff: Staff, { kind, id, details }: Extract<z.output<typeof showcaseUpload>, { kind: Kind }>, bytes: Buffer) {
  const ref = from(kind).doc(id);
  if ((await ref.get()).exists) return "saved";
  const stored = await storeWebsitePicture(bytes, `${kind}/${id}`);
  const common = { published: false, permission: true, position: Date.now(), createdAt: Timestamp.now(), by: staff.name };
  const saved = "category" in details
    ? {
        name: details.name, text: details.text, garment: details.garment, categories: [details.category], slug: slugFor(details.name, id), description: null, fabric: null, care: null,
        pictures: [{ ...stored, id: "first", view: "front", colour: null, alt: null }], price: null, salePrice: null, sizes: [], colours: [], stock: {}, featured: false, isNew: true, ...common,
      }
    : { ...details, picture: stored, ...common };
  try {
    await database().runTransaction(async (t) => {
      t.create(ref, saved);
      record(t, staff, kind === "gallery" ? "Added a picture to the gallery" : `Added a product: ${"name" in details ? details.name : ""}`);
    });
  } catch (error) {
    // Two copies of one request can race. The picture has the same name in both, so keep it if either was saved.
    if ((await ref.get()).exists) return "saved";
    await removeWebsitePicture(stored.publicId);
    throw error;
  }
  return "saved";
}

const MOST_PICTURES = 12;
/** Another photograph of a product: its back, a detail, or another colour. */
export async function addPicture(staff: Staff, { id, product, details }: Extract<z.output<typeof showcaseUpload>, { kind: "picture" }>, bytes: Buffer) {
  const ref = from("products").doc(product);
  const before = await ref.get();
  if (!before.exists) return "not-found";
  const has = (doc: DocumentSnapshot) => picturesOf(doc).some((p) => p.id === id);
  if (has(before)) return "saved";
  if (picturesOf(before).length >= MOST_PICTURES) return "too-many-pictures";
  const stored = await storeWebsitePicture(bytes, `products/${product}/${id}`);
  const result = await database().runTransaction(async (t) => {
    const doc = await t.get(ref);
    if (!doc.exists) return "not-found";
    if (has(doc)) return "saved";
    t.update(ref, { pictures: [...picturesOf(doc), { ...stored, id, ...details }] });
    record(t, staff, `Added a picture of ${doc.get("name")}`);
    return "saved";
  });
  if (result !== "saved") await removeWebsitePicture(stored.publicId);
  rebuild("products");
  return result;
}

async function update(staff: Staff, kind: Kind, item: string, values: Record<string, unknown>, text: string) {
  const result = await database().runTransaction(async (t) => {
    const doc = await t.get(from(kind).doc(item));
    if (!doc.exists) return "not-found";
    t.update(doc.ref, values);
    record(t, staff, `${text}: ${doc.get(kind === "gallery" ? "caption" : "name")}`);
    return "saved";
  });
  rebuild(kind);
  return result;
}

export const editGallery = (staff: Staff, { item, details }: ActionData<"gallery.edit">) => update(staff, "gallery", item, details, "Edited gallery picture");

/** Changes one product with what is stored about it now in hand. */
async function changeProduct(item: string, work: (doc: DocumentSnapshot, t: Transaction) => string) {
  const result = await database().runTransaction(async (t) => {
    const doc = await t.get(from("products").doc(item));
    return doc.exists ? work(doc, t) : "not-found";
  });
  rebuild("products");
  return result;
}

/** Counts stay with their size and colour. A new pair starts at zero, and one that is no longer offered goes. */
export const editProduct = (staff: Staff, { item, details }: ActionData<"products.edit">) =>
  changeProduct(item, (doc, t) => {
    const old = (doc.get("stock") as Record<string, number> | undefined) ?? {};
    const colours = details.colours.length ? details.colours.map((c) => c.id) : [null];
    const stock = Object.fromEntries(details.sizes.flatMap((size) => colours.map((colour) => [variantKey(size, colour), old[variantKey(size, colour)] ?? 0])));
    const known = new Set<string | null>(colours);
    const pictures = picturesOf(doc).map((p) => ({ ...p, colour: known.has(p.colour) ? p.colour : null }));
    t.update(doc.ref, { ...details, stock, pictures, slug: (doc.get("slug") as string | undefined) ?? slugFor(details.name, item), picture: FieldValue.delete(), collection: FieldValue.delete(), updatedAt: Timestamp.now() });
    record(t, staff, `Edited product: ${details.name}`);
    return "saved";
  });

export const setStock = (staff: Staff, { item, counts }: ActionData<"products.stock">) =>
  changeProduct(item, (doc, t) => {
    const stock = { ...((doc.get("stock") as Record<string, number> | undefined) ?? {}) };
    for (const [key, { seen, count }] of Object.entries(counts)) {
      if (!Object.hasOwn(stock, key)) return "changed";
      if (seen === count) continue;
      if (stock[key] !== seen) return "stock-moved";
      stock[key] = count;
    }
    t.update(doc.ref, { stock, updatedAt: Timestamp.now() });
    record(t, staff, `Changed the stock of ${doc.get("name")}`);
    return "saved";
  });

export const editPicture = (staff: Staff, { item, picture, ...words }: ActionData<"picture.edit">) =>
  changeProduct(item, (doc, t) => {
    const pictures = picturesOf(doc);
    if (!pictures.some((p) => p.id === picture)) return "not-found";
    t.update(doc.ref, { pictures: pictures.map((p) => (p.id === picture ? { ...p, ...words } : p)) });
    record(t, staff, `Changed a picture of ${doc.get("name")}`);
    return "saved";
  });

export const orderPictures = (staff: Staff, { item, order }: ActionData<"picture.order">) =>
  changeProduct(item, (doc, t) => {
    const pictures = picturesOf(doc);
    const sorted = order.flatMap((id) => pictures.find((p) => p.id === id) ?? []);
    if (sorted.length !== pictures.length) return "changed";
    t.update(doc.ref, { pictures: sorted });
    record(t, staff, `Changed the order of the pictures of ${doc.get("name")}`);
    return "saved";
  });

export async function removePicture(staff: Staff, { item, picture }: ActionData<"picture.remove">) {
  let publicId: string | undefined;
  const result = await changeProduct(item, (doc, t) => {
    const pictures = picturesOf(doc);
    const gone = pictures.find((p) => p.id === picture);
    if (!gone) return "saved";
    // The shop cannot show a piece without a picture
    if (pictures.length === 1) return "last-picture";
    publicId = gone.publicId;
    t.update(doc.ref, { pictures: pictures.filter((p) => p !== gone) });
    record(t, staff, `Deleted a picture of ${doc.get("name")}`);
    return "saved";
  });
  if (publicId) await removeWebsitePicture(publicId);
  return result;
}

/** Puts a whole list in a new order. Items that were added in the meantime stay in front. */
export async function orderItems(staff: Staff, { kind, order }: ActionData<"showcase.order">) {
  const refs = order.map((id) => from(kind).doc(id));
  const result = await database().runTransaction(async (t) => {
    const docs = await t.getAll(...refs);
    if (docs.some((doc) => !doc.exists)) return "changed";
    const places = docs.map((doc) => (doc.get("position") as number | undefined) ?? 0).sort((a, b) => b - a);
    let last = Infinity;
    // Every place is lower than the one before, even where two were the same
    docs.forEach((doc, i) => { last = Math.min(places[i] as number, last - 1); t.update(doc.ref, { position: last }); });
    record(t, staff, `Changed the order of the ${kind === "gallery" ? "gallery" : "shop"}`);
    return "saved";
  });
  rebuild(kind);
  return result;
}
export const publishItem = (staff: Staff, { kind, item, published }: ActionData<"showcase.publish">) =>
  update(staff, kind, item, { published }, published ? "Put on the website" : "Hid from the website");
export const showFirst = (staff: Staff, { kind, item }: ActionData<"showcase.first">) => update(staff, kind, item, { position: Date.now() }, "Moved to the front");

export async function removeItem(staff: Staff, { kind, item }: ActionData<"showcase.remove">) {
  const publicIds = await database().runTransaction(async (t) => {
    const doc = await t.get(from(kind).doc(item));
    if (!doc.exists) return null;
    t.delete(doc.ref);
    record(t, staff, `Deleted from the ${kind === "gallery" ? "gallery" : "shop"}: ${doc.get(kind === "gallery" ? "caption" : "name")}`);
    return kind === "gallery" ? [doc.get("picture.publicId") as string] : picturesOf(doc).map((p) => p.publicId);
  });
  rebuild(kind);
  if (!publicIds) return "not-found";
  await Promise.all(publicIds.map(removeWebsitePicture));
  return "saved";
}
