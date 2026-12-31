import { notFound, redirect } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { ProductTile } from "@/components/shop/product-tile";
import { ProductView } from "@/components/shop/product-view";
import { SectionHeading } from "@/components/ui/section";
import { StructuredData } from "@/components/ui/structured-data";
import { sampleProducts } from "@/content/sample-products";
import { site } from "@/shared/site";
import { pageMetadata } from "@/lib/page-metadata";
import { availability, priceNow, type Product } from "@/shared/shop/product";
import { productsForVisitors } from "@/lib/api/website";

export const revalidate = 60;
export const generateStaticParams = async () => (await productsForVisitors()).map(({ slug }) => ({ slug }));

const find = async (slug: string) => (await productsForVisitors()).find((product) => product.slug === slug);

export async function generateMetadata({ params }: PageProps<"/product/[slug]">) {
  const product = await find((await params).slug);
  if (!product) return {};
  return pageMetadata({ title: product.name, description: product.text, path: `/product/${product.slug}`, draft: product.sample });
}

/** The same garment or a shared category, nearest first. */
function related(product: Product, all: Product[]) {
  const near = (other: Product) => Number(other.garment === product.garment) * 2 + other.categories.filter((id) => product.categories.includes(id)).length;
  return all.filter((other) => other.id !== product.id && near(other) > 0).sort((a, b) => near(b) - near(a)).slice(0, 4);
}

/** For search engines: only what is true of a piece that can be bought. */
function listing(product: Product) {
  const price = priceNow(product);
  if (product.sample || price === null) return null;
  const { src } = product.pictures[0];
  return {
    "@type": "Product", name: product.name, description: product.description ?? product.text, image: src.startsWith("http") ? src : `${site.url}${src}`, brand: { "@type": "Brand", name: site.name },
    offers: { "@type": "Offer", url: `${site.url}/product/${product.slug}`, price, priceCurrency: "INR", availability: `https://schema.org/${availability(product) === "in-stock" ? "InStock" : "OutOfStock"}` },
  };
}

export default async function ProductPage({ params }: PageProps<"/product/[slug]">) {
  const { slug } = await params;
  const all = await productsForVisitors();
  const product = all.find((other) => other.slug === slug);
  if (!product) {
    // The page of a sample that has been put on sale leads to the piece itself
    const name = sampleProducts.find((sample) => sample.slug === slug)?.name;
    const onSale = name && all.find((other) => other.trial && other.name === name);
    if (onSale) redirect(`/product/${onSale.slug}`);
    notFound();
  }
  const [category] = product.categories;
  const [filed] = product.filed;
  const more = related(product, all);
  const data = listing(product);
  const facts = ([["Fabric", product.fabric], ["Care", product.care]] as const).filter(([, text]) => text);
  return (
    <>
      <div className="wrap pt-24"><Breadcrumbs trail={[{ label: "Ready to Wear", href: "/shop" }, ...(category && filed ? [{ label: filed, href: `/shop/${category}` }] : []), { label: product.name, href: `/product/${slug}` }]} /></div>
      <ProductView
        product={product}
        head={<><h1 className="product-name">{product.name}</h1><p className="text-muted lead mt-4 max-w-[40ch]">{product.text}</p></>}
      >
        {product.description && <p className="mt-8 max-w-[56ch] whitespace-pre-line">{product.description}</p>}
        <div className="mt-8">
          {facts.map(([title, text]) => (
            <details key={title} className="faq product-fact" open={title === "Fabric"}>
              <summary>{title}<span aria-hidden="true" className="faq-mark relative size-3.5" /></summary>
              <p className="text-muted max-w-[56ch] pb-5 whitespace-pre-line">{text}</p>
            </details>
          ))}
          {product.trial && <p className="text-muted caption">A trial piece with a sample photograph, here while the shop is being tested.</p>}
          {product.sample && <p className="text-muted caption">Fabric, care, sizes and price will stand here for AFSAIRA’s own pieces.</p>}
        </div>
      </ProductView>
      {more.length > 0 && (
        <section className="wrap py-section">
          <SectionHeading title="You may also like" />
          <ul className="product-grid product-grid-full mt-head">
            {more.map((other) => <li key={other.id} data-reveal="deal"><ProductTile product={other} /></li>)}
          </ul>
        </section>
      )}
      {data && <StructuredData data={data} />}
    </>
  );
}
