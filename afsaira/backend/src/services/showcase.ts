import { FieldValue, Timestamp, type DocumentSnapshot, type Transaction } from "firebase-admin/firestore";
import { NEW_ARRIVALS, type CategoryId } from "@/shared/content/categories";
import { galleryCategory } from "@/shared/content/gallery-occasions";
import type { GarmentId } from "@/shared/content/garments";
import { sampleNames } from "@/shared/samples";
import type { ActionData } from "@/shared/admin/shapes";
import type { z } from "@/shared/zod";
import { MOST_PICTURES, type newProduct, type showcaseUpload } from "@/shared/admin/shapes";
import { variantKey, type Colour, type Product, type View } from "@/shared/shop/product";
import { record } from "./activity";
import type { Staff } from "./admin/staff";
import { removeWebsitePicture, storeWebsitePicture } from "./pictures";
import { database, firebaseIsSetUp } from "./services";
import { readSettings } from "./site-settings";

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
    categories: (doc.get("categories") as string[] | undefined) ?? [doc.get("collection") === "girls" ? "girls" : earlierCategory[garment]],
    garment, pictures: [first, ...rest], price: (doc.get("price") as number | null | undefined) ?? null, salePrice: (doc.get("salePrice") as number | null | undefined) ?? null,
    sizes: (doc.get("sizes") as string[] | undefined) ?? [], colours: ((doc.get("colours") as Colour[] | undefined) ?? []).filter((c) => colourId.test(c.id)),
    stock: (doc.get("stock") as Record<string, number> | undefined) ?? {}, featured: doc.get("featured") === true, isNew: doc.get("isNew") === true, sample: false, trial: doc.get("trial") === true,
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

/** What visitors see: published pictures only, newest first. */
export const galleryForVisitors = async () => (firebaseIsSetUp() ? (await listGallery()).filter((item) => item.published).map(({ published: _published, ...item }) => item) : []);
export const productsForVisitors = async (): Promise<Product[]> =>
  firebaseIsSetUp() ? (await listProducts()).filter((item) => item.published).map(({ published: _p, pictureIds: _i, left: _l, ...product }) => product) : [];

/** One published product, by its id or by the name in its web address. */
export async function productForVisitors(key: string): Promise<Product | null> {
  if (!firebaseIsSetUp() || !/^[\w-]{1,80}$/.test(key)) return null;
  const direct = await from("products").doc(key).get();
  const doc = direct.exists ? direct : (await from("products").where("slug", "==", key).limit(1).get()).docs[0];
  return doc && doc.get("published") === true ? readProduct(doc) : null;
}

/** The design somebody chose in the gallery or the shop before they opened the booking form. */
export async function findIdea(id: string): Promise<{ id: string; caption: string; src: string | null } | null> {
  if (Object.hasOwn(sampleNames, id)) return { id, caption: sampleNames[id] as string, src: null };
  const picture = await from("gallery").doc(id).get();
  if (picture.exists && picture.get("published") === true) return { id, caption: picture.get("caption") as string, src: (picture.get("picture") as StoredPicture).url };
  const product = await productForVisitors(id);
  return product && { id, caption: product.name, src: product.pictures[0].src };
}

const slugFor = (name: string, id: string) => `${name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "piece"}-${id.slice(0, 6)}`;

/** New pictures start hidden, so staff can check them before visitors see them. */
export async function addToShowcase(staff: Staff, { kind, id, details }: Extract<z.output<typeof showcaseUpload>, { kind: "gallery" }>, bytes: Buffer) {
  const ref = from(kind).doc(id);
  if ((await ref.get()).exists) return "saved";
  const stored = await storeWebsitePicture(bytes, `${kind}/${id}`);
  const common = { published: false, permission: true, position: Date.now(), createdAt: Timestamp.now(), by: staff.name };
  const saved = { ...details, picture: stored, ...common };
  try {
    await database().runTransaction(async (t) => {
      t.create(ref, saved);
      record(t, staff, "Added a picture to the gallery");
    });
  } catch (error) {
    // Two copies of one request can race. The picture has the same name in both, so keep it if either was saved.
    if ((await ref.get()).exists) return "saved";
    await removeWebsitePicture(stored.publicId);
    throw error;
  }
  return "saved";
}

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
  return result;
}

export const editGallery = (staff: Staff, { item, details }: ActionData<"gallery.edit">) => update(staff, "gallery", item, details, "Edited gallery picture");

/** Changes one product with what is stored about it now in hand. */
async function changeProduct(item: string, work: (doc: DocumentSnapshot, t: Transaction) => string) {
  const result = await database().runTransaction(async (t) => {
    const doc = await t.get(from("products").doc(item));
    return doc.exists ? work(doc, t) : "not-found";
  });
  return result;
}

/** Every category has to be on the list that staff keep. */
export async function knowsCategories(ids: string[]) {
  const { list } = await readSettings("categories");
  return ids.every((id) => id !== NEW_ARRIVALS && list.some((category) => category.id === id));
}

/** A whole product in one step: its words, prices, pictures and stock. Hidden unless `published`. */
export async function createProduct(staff: Staff, { id, details, stock: counts, published, pictures, permission, trial }: z.output<typeof newProduct>, files: Buffer[]) {
  const ref = from("products").doc(id);
  if ((await ref.get()).exists) return "saved";
  if (!(await knowsCategories(details.categories))) return "no-category";
  const colours = new Set(details.colours.map((c) => c.id));
  const stored: ProductPictureRecord[] = [];
  const undo = () => Promise.allSettled(stored.map((picture) => removeWebsitePicture(picture.publicId)));
  try {
    for (const [i, picture] of pictures.entries()) stored.push({ ...(await storeWebsitePicture(files[i] as Buffer, `products/${id}/${picture.id}`)), ...picture, colour: picture.colour && colours.has(picture.colour) ? picture.colour : null });
    const stock = Object.fromEntries(variantsOf(details).map((key) => [key, counts[key] ?? 0]));
    await database().runTransaction(async (t) => {
      const now = Timestamp.now();
      t.create(ref, { ...details, stock, slug: slugFor(details.name, id), pictures: stored, published, permission, trial, position: now.toMillis(), createdAt: now, updatedAt: now, by: staff.name });
      record(t, staff, `Added a ${trial ? "trial " : ""}product: ${details.name}${published ? "" : ", hidden"}`);
    });
  } catch (error) {
    // Two copies of one request can race. The pictures have the same names in both, so keep them if either was saved.
    if ((await ref.get()).exists) return "saved";
    await undo();
    throw error;
  }
  return "saved";
}
const variantsOf = ({ sizes, colours }: { sizes: string[]; colours: Colour[] }) => sizes.flatMap((size) => (colours.length ? colours.map((c) => variantKey(size, c.id)) : [variantKey(size, null)]));

/** Counts stay with their size and colour. A new pair starts at zero, and one that is no longer offered goes. */
export async function editProduct(staff: Staff, { item, details }: ActionData<"products.edit">) {
  if (!(await knowsCategories(details.categories))) return "no-category";
  return changeProduct(item, (doc, t) => {
    const old = (doc.get("stock") as Record<string, number> | undefined) ?? {};
    const stock = Object.fromEntries(variantsOf(details).map((key) => [key, old[key] ?? 0]));
    const known = new Set<string | null>(details.colours.map((c) => c.id));
    const pictures = picturesOf(doc).map((p) => ({ ...p, colour: known.has(p.colour) ? p.colour : null }));
    t.update(doc.ref, { ...details, stock, pictures, slug: (doc.get("slug") as string | undefined) ?? slugFor(details.name, item), picture: FieldValue.delete(), collection: FieldValue.delete(), updatedAt: Timestamp.now() });
    record(t, staff, `Edited product: ${details.name}`);
    return "saved";
  });
}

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
  if (!publicIds) return "not-found";
  await Promise.all(publicIds.map(removeWebsitePicture));
  return "saved";
}
