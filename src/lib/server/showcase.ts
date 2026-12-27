import "server-only";
import { Timestamp, type DocumentSnapshot } from "firebase-admin/firestore";
import { revalidatePath } from "next/cache";
import { galleryItems, type GalleryItem } from "@/content/gallery";
import type { Occasion } from "@/content/gallery-occasions";
import type { GarmentId } from "@/content/garments";
import type { ActionData } from "@/lib/admin/shapes";
import type { z } from "@/lib/zod";
import type { showcaseUpload } from "@/lib/admin/shapes";
import { record } from "./activity";
import type { Staff } from "./admin/staff";
import { removeWebsitePicture, storeWebsitePicture } from "./pictures";
import { database, firebaseIsSetUp } from "./services";

/** AFSAIRA's own pictures: the design gallery and the catalogue. Managed under /admin. */

type Kind = "gallery" | "products";
type StoredPicture = { publicId: string; url: string; width: number; height: number };
export type WebsitePicture = { src: string; width: number; height: number };

const from = (kind: Kind) => database().collection(kind);
const picture = (doc: DocumentSnapshot): WebsitePicture => {
  const { url, width, height } = doc.get("picture") as StoredPicture;
  return { src: url, width, height };
};

const galleryRow = (doc: DocumentSnapshot) => ({
  id: doc.id, published: doc.get("published") === true, picture: picture(doc),
  caption: doc.get("caption") as string, occasion: doc.get("occasion") as Occasion,
});
const productRow = (doc: DocumentSnapshot) => ({
  id: doc.id, published: doc.get("published") === true, picture: picture(doc),
  name: doc.get("name") as string, text: doc.get("text") as string, collection: doc.get("collection") as "women" | "girls",
  garment: doc.get("garment") as GarmentId, price: (doc.get("price") as number | null) ?? null,
});
export type ProductRow = ReturnType<typeof productRow>;

export const listGallery = async () => (await from("gallery").orderBy("position", "desc").limit(200).get()).docs.map(galleryRow);
export const listProducts = async () => (await from("products").orderBy("position", "desc").limit(200).get()).docs.map(productRow);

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
    console.warn("Built without the gallery and catalogue: the database could not be reached.");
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

export const productsForVisitors = async (collection: "women" | "girls") =>
  (await forVisitors(listProducts)).filter((item) => item.published && item.collection === collection);

function rebuild(kind: Kind) {
  for (const path of kind === "gallery" ? ["/", "/gallery"] : ["/collections/women", "/collections/girls"]) revalidatePath(path);
}

/** New pictures start hidden, so staff can check them before visitors see them. */
export async function addToShowcase(staff: Staff, { kind, id, details }: z.output<typeof showcaseUpload>, bytes: Buffer) {
  const ref = from(kind).doc(id);
  if ((await ref.get()).exists) return "saved";
  const stored = await storeWebsitePicture(bytes, `${kind}/${id}`);
  try {
    await database().runTransaction(async (t) => {
      t.create(ref, { ...details, picture: stored, published: false, permission: true, position: Date.now(), createdAt: Timestamp.now(), by: staff.name });
      record(t, staff, `Added a picture to the ${kind === "gallery" ? "gallery" : "catalogue"}`);
    });
  } catch (error) {
    // Two copies of one request can race. The picture has the same name in both, so keep it if either was saved.
    if ((await ref.get()).exists) return "saved";
    await removeWebsitePicture(stored.publicId);
    throw error;
  }
  return "saved";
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
export const editProduct = (staff: Staff, { item, details }: ActionData<"products.edit">) => update(staff, "products", item, details, "Edited catalogue piece");
export const publishItem = (staff: Staff, { kind, item, published }: ActionData<"showcase.publish">) =>
  update(staff, kind, item, { published }, published ? "Put on the website" : "Hid from the website");
export const showFirst = (staff: Staff, { kind, item }: ActionData<"showcase.first">) => update(staff, kind, item, { position: Date.now() }, "Moved to the front");

export async function removeItem(staff: Staff, { kind, item }: ActionData<"showcase.remove">) {
  const publicId = await database().runTransaction(async (t) => {
    const doc = await t.get(from(kind).doc(item));
    if (!doc.exists) return null;
    t.delete(doc.ref);
    record(t, staff, `Deleted from the ${kind === "gallery" ? "gallery" : "catalogue"}: ${doc.get(kind === "gallery" ? "caption" : "name")}`);
    return doc.get("picture.publicId") as string;
  });
  rebuild(kind);
  if (!publicId) return "not-found";
  await removeWebsitePicture(publicId);
  return "saved";
}
