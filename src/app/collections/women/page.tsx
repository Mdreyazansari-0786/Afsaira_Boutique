import { CollectionPage } from "@/components/collections/collection-page";
import { womenCollection } from "@/content/collections";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata({
  title: womenCollection.title,
  description: womenCollection.description,
  path: "/collections/women",
});

export default function WomenCollectionPage() {
  return <CollectionPage collection={womenCollection} />;
}
