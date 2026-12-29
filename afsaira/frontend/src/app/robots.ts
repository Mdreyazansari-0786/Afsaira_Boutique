import type { MetadataRoute } from "next";
import { isIndexable } from "@/lib/page-metadata";
import { site } from "@/shared/site";

export default function robots(): MetadataRoute.Robots {
  if (!isIndexable) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin"] }, sitemap: `${site.url}/sitemap.xml` };
}
