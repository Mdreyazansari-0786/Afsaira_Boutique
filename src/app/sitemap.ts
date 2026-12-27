import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { privacy, refunds, shipping, terms } from "@/content/policies";

/** Policies join by themselves once they are in force. */
const policies = [privacy, terms, shipping, refunds].filter((policy) => policy.effectiveFrom).map((policy) => policy.href);
const paths = ["", "/about", "/collections", "/collections/women", "/collections/girls", "/gallery", "/custom-stitching", "/track-order", "/contact"];

export default function sitemap(): MetadataRoute.Sitemap {
  return [...paths, ...policies].map((path) => ({ url: `${site.url}${path}`, changeFrequency: "monthly", priority: path ? 0.7 : 1 }));
}
