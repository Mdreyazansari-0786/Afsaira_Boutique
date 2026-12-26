import { CollectionPage } from "@/components/collections/collection-page";
import { girlsCollection } from "@/content/collections";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata({
  title: girlsCollection.title,
  description: girlsCollection.description,
  path: "/collections/girls",
});

export default function GirlsCollectionPage() {
  return <CollectionPage collection={girlsCollection} />;
}
