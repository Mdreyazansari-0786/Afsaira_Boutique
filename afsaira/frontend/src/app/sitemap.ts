import type { MetadataRoute } from "next";
import { site } from "@/shared/site";
import { privacy, refunds, shipping, terms } from "@/content/policies";
import { productsForVisitors, shownCategories } from "@/lib/api/website";

/** Policies join by themselves once they are in force. */
const policies = [privacy, terms, shipping, refunds].filter((policy) => policy.effectiveFrom).map((policy) => policy.href);
const paths = ["", "/shop", "/custom-stitching", "/gallery", "/about", "/track-order", "/contact"];

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Sample pieces are not worth finding
  const pieces = (await productsForVisitors()).filter((product) => !product.sample).map((product) => `/product/${product.slug}`);
  const shelves = (await shownCategories()).map(({ id }) => `/shop/${id}`);
  return [...paths, ...shelves, ...pieces, ...policies].map((path) => ({ url: `${site.url}${path}`, changeFrequency: path.startsWith("/shop") || !path ? "weekly" : "monthly", priority: path ? 0.7 : 1 }));
}
