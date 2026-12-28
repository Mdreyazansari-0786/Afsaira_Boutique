import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { StitchingCta } from "@/components/layout/stitching-cta";
import { categories, type CategoryId } from "@/content/categories";
import { sampleNote } from "@/content/home";
import { productsForVisitors } from "@/lib/server/showcase";
import { ShopView } from "./shop-view";

export const shopIntro = { title: "The Shop", text: "Finished pieces from AFSAIRA, and shapes we can make for you." };

/** The whole shop, or one category of it. */
export async function ShopPage({ category }: { category: CategoryId | null }) {
  const products = await productsForVisitors();
  const { title, text } = category ? { title: categories[category].name, text: categories[category].text } : shopIntro;
  return (
    <>
      <div className="wrap pt-28 pb-section">
        <Breadcrumbs trail={[{ label: "Shop", href: "/shop" }, ...(category ? [{ label: title, href: `/shop/${category}` }] : [])]} />
        <header className="mt-8 mb-10 flex flex-wrap items-end justify-between gap-x-column gap-y-4 lg:mt-10">
          {/* No entrance here: people came to shop, and the page counts as loaded sooner */}
          <h1 className="display-1">{title}</h1>
          <p className="lead text-muted max-w-[36ch] pb-2">{text}</p>
        </header>
        {products.some((product) => product.sample) && <p className="note mb-10">{sampleNote} Nothing here can be bought yet.</p>}
        <ShopView products={products} category={category} />
      </div>
      <StitchingCta />
    </>
  );
}
