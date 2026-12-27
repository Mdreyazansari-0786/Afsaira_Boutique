import type { MetadataRoute } from "next";
import { site } from "@/config/site";

/** Finished pages only. Add each page here when it replaces its "coming soon" version. */
const paths = ["", "/about", "/collections", "/collections/women", "/collections/girls", "/gallery", "/custom-stitching", "/track-order", "/contact"];

export default function sitemap(): MetadataRoute.Sitemap {
  return paths.map((path) => ({ url: `${site.url}${path}`, changeFrequency: "monthly", priority: path ? 0.7 : 1 }));
}
