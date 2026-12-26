import type { MetadataRoute } from "next";
import { site } from "@/config/site";

/** Finished pages only. Add each page here when it replaces its "coming soon" version. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: site.url, changeFrequency: "monthly", priority: 1 }];
}
