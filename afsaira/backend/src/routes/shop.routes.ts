import { Router } from "express";
import { newProduct, productDetails, categoryAdd, categoryEdit, categoryOrder } from "@/shared/admin/shapes";
import { pictureLimits } from "@/shared/enquiry/options";
import { checkoutShape, MOST_LINES } from "@/shared/shop/bag";
import { inCategory } from "@/shared/shop/product";
import { z } from "@/shared/zod";
import { check, databaseReady, limit, outcome, readBody, refuse, requireCustomer, requireStaff } from "../http/checks";
import { after } from "../http/context";
import { reply } from "../http/reply";
import { route } from "../http/route";
import { getOrderForStaff } from "../services/admin/orders";
import { may } from "../services/admin/staff";
import { identify } from "../services/admin/staff";
import { addCategory, editCategory, listCategories, orderCategories, removeCategory } from "../services/categories";
import { isPicture } from "../services/pictures";
import { readForm } from "../services/request";
import { cancelUnpaid, freeUnpaid, getShopOrder, listShopOrders, lookUp, placeOrder, shopTerms } from "../services/shop";
import { createProduct, editProduct, productForVisitors, productsForVisitors, removeItem } from "../services/showcase";

/** Ready-to-wear: products, categories, the bag and orders. */

const id = z.string().regex(/^[\w-]{1,64}$/);

export const products = Router();
/** Everything that is for sale. `category` and `search` narrow it down. */
products.get("/", route(async ({ query }) => {
  const [category, search] = [query.get("category"), query.get("search")?.trim().toLowerCase().slice(0, 60)];
  const found = (await productsForVisitors()).filter((product) => (!category || inCategory(product, category)) && (!search || `${product.name} ${product.text} ${product.fabric ?? ""}`.toLowerCase().includes(search)));
  return reply(200, { products: found });
}));
products.get("/:id", databaseReady, route(async ({ params }) => {
  const product = (await productForVisitors(params.id ?? "")) ?? refuse(404, "not-found");
  return reply(200, { product });
}));

/** One product in one request: `details` as JSON and a file for each picture. */
products.post("/", requireStaff("website"), route(async ({ request, staff }) => {
  const form = await readForm(request, pictureLimits.eachBytes * 12 + 50_000);
  if (form === "too-large") return refuse(413, "too-large");
  let details: unknown;
  try {
    details = JSON.parse(String(form?.get("details")));
  } catch {
    refuse(400, "unreadable");
  }
  const product = check(newProduct, details);
  const files = await Promise.all((form?.getAll("pictures") ?? []).map(async (file) => (typeof file === "string" ? Buffer.alloc(0) : Buffer.from(await file.arrayBuffer()))));
  if (files.length !== product.pictures.length || files.some((file) => file.length > pictureLimits.eachBytes || !isPicture(file))) refuse(422, "invalid", { errors: { pictures: "Choose JPG, PNG or WebP pictures." } });
  return outcome(await createProduct(staff, product, files), { id: product.id }, 201);
}));
products.put("/:id", requireStaff("website"), route(async ({ request, staff, params }) => outcome(await editProduct(staff, { item: check(id, params.id), details: await readBody(request, productDetails, 20_000) }))));
products.delete("/:id", requireStaff("website"), route(async ({ staff, params }) => outcome(await removeItem(staff, { kind: "products", item: check(id, params.id) }))));

export const categories = Router();
categories.get("/", route(async () => reply(200, { categories: (await listCategories()).filter((category) => category.shown) })));
categories.post("/", requireStaff("website"), route(async ({ request, staff }) => outcome(await addCategory(staff, await readBody(request, categoryAdd)), {}, 201)));
categories.put("/order", requireStaff("website"), route(async ({ request, staff }) => outcome(await orderCategories(staff, await readBody(request, categoryOrder)))));
categories.put("/:id", requireStaff("website"), route(async ({ request, staff, params }) => outcome(await editCategory(staff, { ...(await readBody(request, categoryAdd)), category: check(categoryEdit.shape.category, params.id) }))));
categories.delete("/:id", requireStaff("website"), route(async ({ staff, params }) => outcome(await removeCategory(staff, { category: check(categoryEdit.shape.category, params.id) }))));

/** What the pieces in a bag or wishlist cost now, how many are left, and how they can be paid. */
export const cart = Router();
const cartShape = z.strictObject({ products: z.array(id).max(Math.max(60, MOST_LINES)) });
cart.post("/check", databaseReady, route(async ({ request }) => {
  const body = await readBody(request, cartShape);
  await limit("shop-look", 600, 20_000);
  const [found, terms] = await Promise.all([lookUp([...new Set(body.products)]), shopTerms()]);
  return reply(200, { products: found, terms });
}));

export const orders = Router();
/** Makes an order at the prices and with the stock of this moment. No money moves here. */
orders.post("/", requireCustomer, route(async ({ request, customer }) => {
  const result = await placeOrder(customer, await readBody(request, checkoutShape));
  after(() => freeUnpaid(3));
  if (result.state !== "placed") return reply(result.state === "closed" ? 503 : result.state === "too-many" ? 429 : 409, { code: result.state });
  const saved = await getShopOrder(customer.uid, result.order);
  return reply(201, { order: result.order, reference: saved?.reference ?? null });
}));
orders.get("/my", requireCustomer, route(async ({ customer }) => reply(200, { orders: await listShopOrders(customer.uid) })));
/** The customer's own order. Staff who handle orders can open any, unless `own=true` asks for their own only. */
orders.get("/:id", requireCustomer, route(async ({ customer, params, query }) => {
  const own = await getShopOrder(customer.uid, params.id ?? "");
  if (own) return reply(200, { order: own });
  const staff = query.get("own") === "true" ? null : (await identify()).staff;
  const order = staff && may(staff, ["orders", "money"]) ? await getOrderForStaff(params.id ?? "") : null;
  return order ? reply(200, { order }) : refuse(404, "not-found");
}));
/** Drops an order that has not been paid. Paid ones are cancelled by staff, because money has to go back. */
orders.delete("/:id", requireCustomer, route(async ({ customer, params }) => outcome(await cancelUnpaid(customer, check(id, params.id)))));
