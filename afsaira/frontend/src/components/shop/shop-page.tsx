import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { StitchingCta } from "@/components/layout/stitching-cta";
import { Steps } from "@/components/ui/steps";
import { ordering, sampleNote } from "@/content/home";
import { productsForVisitors, shownCategories } from "@/lib/api/website";
import { ShopView } from "./shop-view";

export const shopIntro = { title: "Ready to Wear", text: "Finished outfits from AFSAIRA. Choose your size, order online, and wear it." };

/** The whole shop, or one category of it. */
export async function ShopPage({ category }: { category: { id: string; name: string; text: string } | null }) {
  const [products, categories] = await Promise.all([productsForVisitors(), shownCategories()]);
  const { title, text } = category ? { title: category.name, text: category.text } : shopIntro;
  return (
    <>
      <div className="wrap pt-28 pb-section">
        <Breadcrumbs trail={[{ label: "Ready to Wear", href: "/shop" }, ...(category ? [{ label: title, href: `/shop/${category.id}` }] : [])]} />
        <header className="mt-8 mb-10 flex flex-wrap items-end justify-between gap-x-column gap-y-4 lg:mt-10">
          {/* No entrance here: people came to shop, and the page counts as loaded sooner */}
          <h1 className="display-1">{title}</h1>
          <p className="lead text-muted max-w-[36ch] pb-2">{text}</p>
        </header>
        {products.some((product) => product.sample) && <p className="note mb-10">{sampleNote} Nothing here can be bought yet.</p>}
        <ShopView products={products} category={category?.id ?? null} categories={categories.map(({ id, name }) => ({ id, name }))} />
        <section aria-labelledby="ordering" className="mt-section">
          <h2 id="ordering" data-lines className="display-2">{ordering.title}</h2>
          <Steps steps={ordering.steps} />
        </section>
      </div>
      <StitchingCta />
    </>
  );
}
