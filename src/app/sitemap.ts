import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { categoryIds } from "@/content/categories";
import { privacy, refunds, shipping, terms } from "@/content/policies";
import { productsForVisitors } from "@/lib/server/showcase";

/** Policies join by themselves once they are in force. */
const policies = [privacy, terms, shipping, refunds].filter((policy) => policy.effectiveFrom).map((policy) => policy.href);
const paths = ["", "/shop", ...categoryIds.map((id) => `/shop/${id}`), "/custom-stitching", "/gallery", "/about", "/track-order", "/contact"];

export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Sample pieces are not worth finding
  const pieces = (await productsForVisitors()).filter((product) => !product.sample).map((product) => `/product/${product.slug}`);
  return [...paths, ...pieces, ...policies].map((path) => ({ url: `${site.url}${path}`, changeFrequency: path.startsWith("/shop") || !path ? "weekly" : "monthly", priority: path ? 0.7 : 1 }));
}
