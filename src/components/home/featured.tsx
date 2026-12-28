import { ProductTile } from "@/components/shop/product-tile";
import { ButtonLink } from "@/components/ui/button";
import { featured, sampleNote } from "@/content/home";
import { productsForVisitors } from "@/lib/server/showcase";

/** Pieces that staff marked as featured come first, and others fill the rows, so that no place stays empty. */
export async function featuredProducts() {
  const all = await productsForVisitors();
  const inOrder = [...all.filter((product) => product.featured), ...all.filter((product) => !product.featured)];
  return inOrder.slice(0, inOrder.length < 8 ? Math.max(4, inOrder.length - (inOrder.length % 4)) : 8);
}

export async function Featured() {
  const pieces = await featuredProducts();
  if (!pieces.length) return null;
  return (
    <section className="wrap pb-band">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-x-column gap-y-5">
        <h2 data-lines className="display-2">{featured.title}</h2>
        <ButtonLink href={featured.link.href} variant="outline">{featured.link.label}</ButtonLink>
      </div>
      <ul className="product-grid product-grid-full">
        {pieces.map((product) => <li key={product.id} data-reveal="deal"><ProductTile product={product} /></li>)}
      </ul>
      {pieces.some((product) => product.sample) && <p className="text-muted caption mt-8">{sampleNote}</p>}
    </section>
  );
}
