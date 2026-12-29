import { Timestamp, type Transaction } from "firebase-admin/firestore";
import type { ActionData } from "@/shared/admin/shapes";
import { isBuiltIn, type Category } from "@/shared/content/categories";
import { settingShapes, startingSettings } from "@/shared/settings";
import { record } from "./activity";
import type { Staff } from "./admin/staff";
import { database } from "./services";
import { readSettings } from "./site-settings";

/** The shop's categories, kept as one list so that their order is always whole. */
const ref = () => database().collection("settings").doc("categories");
const products = () => database().collection("products");

export const listCategories = async (): Promise<Category[]> => (await readSettings("categories")).list;

/** For staff: also how many products are filed under each. */
export async function listCategoriesForStaff() {
  const [list, found] = await Promise.all([listCategories(), products().select("categories").limit(1000).get()]);
  const filed = found.docs.flatMap((doc) => (doc.get("categories") as string[] | undefined) ?? []);
  return list.map((category) => ({ ...category, builtIn: isBuiltIn(category.id), products: filed.filter((id) => id === category.id).length }));
}

async function change(staff: Staff, work: (list: Category[], t: Transaction) => Category[] | string | Promise<Category[] | string>, text: string) {
  return database().runTransaction(async (t) => {
    const stored = settingShapes.categories.safeParse((await t.get(ref())).get("values"));
    const next = await work(stored.success ? stored.data.list : startingSettings.categories.list, t);
    if (typeof next === "string") return next;
    t.set(ref(), { values: { list: next }, by: staff.name, updatedAt: Timestamp.now() });
    record(t, staff, text);
    return "saved";
  });
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function addCategory(staff: Staff, words: ActionData<"category.add">) {
  const id = words.name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  return change(staff, (list) => {
    if (!id) return "bad-name";
    if (list.some((one) => one.id === id || sameName(one.name, words.name))) return "category-exists";
    return list.length >= 40 ? "too-many-categories" : [...list, { id, ...words }];
  }, `Added the category ${words.name}`);
}

export const editCategory = (staff: Staff, { category, ...words }: ActionData<"category.edit">) =>
  change(staff, (list) => {
    if (!list.some((one) => one.id === category)) return "not-found";
    if (list.some((one) => one.id !== category && sameName(one.name, words.name))) return "category-exists";
    return list.map((one) => (one.id === category ? { id: category, ...words } : one));
  }, `Changed the category ${words.name}`);

export const orderCategories = (staff: Staff, { order }: ActionData<"category.order">) =>
  change(staff, (list) => {
    const sorted = order.flatMap((id) => list.find((one) => one.id === id) ?? []);
    return sorted.length === list.length && new Set(order).size === order.length ? sorted : "changed";
  }, "Changed the order of the categories");

/** Only a category of your own that no product uses. The ten built-in ones can be hidden, because pages and photographs belong to them. */
export const removeCategory = (staff: Staff, { category }: ActionData<"category.remove">) =>
  change(staff, async (list, t) => {
    if (!list.some((one) => one.id === category)) return "not-found";
    if (isBuiltIn(category)) return "category-built-in";
    if (!(await t.get(products().where("categories", "array-contains", category).limit(1))).empty) return "category-in-use";
    return list.filter((one) => one.id !== category);
  }, `Deleted the category ${category}`);
