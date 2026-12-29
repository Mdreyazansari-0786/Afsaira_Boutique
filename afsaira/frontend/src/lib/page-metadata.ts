import type { Metadata } from "next";
import { site } from "@/shared/site";

/** Search engines are kept out until launch. */
export const isIndexable = process.env.SITE_INDEXABLE === "true";

type Options = { title: string; description: string; path: string; draft?: boolean };

/** Search and sharing details for an inner page. Drafts stay out of search. */
export function pageMetadata({ title, description, path, draft }: Options): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", locale: "en_IN", siteName: site.fullName, title, description, url: path, images: "/opengraph-image.png" },
    ...(draft && { robots: { index: false, follow: true } }),
  };
}
