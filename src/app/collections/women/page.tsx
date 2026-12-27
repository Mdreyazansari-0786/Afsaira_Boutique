import { CollectionPage } from "@/components/collections/collection-page";
import { girlsCollection, womenCollection } from "@/content/collections";
import { pageMetadata } from "@/lib/page-metadata";
import { productsForVisitors } from "@/lib/server/showcase";

export const metadata = pageMetadata({
  title: womenCollection.title,
  description: womenCollection.description,
  path: womenCollection.href,
});

/** Rebuilt when staff change the catalogue, and once a day in any case. */
export const revalidate = 86400;

export default async function WomenCollectionPage() {
  return <CollectionPage collection={womenCollection} pieces={await productsForVisitors("women")} next={girlsCollection} />;
}
