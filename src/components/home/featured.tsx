import { ProductTile } from "@/components/shop/product-tile";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { TextLink } from "@/components/ui/text-link";
import { bespoke, featured, sampleNote, ways } from "@/content/home";
import type { Photograph } from "@/content/gallery";
import { productsForVisitors } from "@/lib/server/showcase";

/** Pieces that staff marked as featured come first, and others fill the rows, so that no place stays empty. */
export async function featuredProducts() {
  const all = await productsForVisitors();
  const inOrder = [...all.filter((product) => product.featured), ...all.filter((product) => !product.featured)];
  return inOrder.slice(0, inOrder.length < 8 ? Math.max(4, inOrder.length - (inOrder.length % 4)) : 8);
}

/** The places left over in a last row, for each number of columns the grid can have. */
const left = (count: number, columns: number) => (columns - (count % columns)) % columns;

/** Fills what a short choice of pieces leaves open, so that the row is never half empty. */
function Filler({ count }: { count: number }) {
  if (count === 8) return null;
  const [two, three, four] = [left(count, 2), left(count, 3), left(count, 4)];
  if (!two && !three && !four) return null;
  return (
    <li className="filler on-photo" style={{ "--two": two, "--three": three, "--four": four } as React.CSSProperties} data-two={two > 0} data-three={three > 0} data-four={four > 0}>
      <Photo photo={ways.made.photos[0] as Photograph} alt="" fill sizes="(min-width: 64rem) 66vw, 100vw" className="object-cover" />
      <div className="filler-words">
        <p className="display-3 font-serif">{bespoke.title}</p>
        <TextLink href={bespoke.link.href}>{bespoke.link.label}</TextLink>
      </div>
    </li>
  );
}

export async function Featured() {
  const pieces = await featuredProducts();
  if (!pieces.length) return null;
  return (
    <section className="wrap pb-band">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-x-column gap-y-5">
        <div>
          <h2 data-lines className="display-2">{featured.title}</h2>
          <p className="lead text-muted mt-3 max-w-[40ch]">{featured.text}</p>
        </div>
        <ButtonLink href={featured.link.href} variant="outline">{featured.link.label}</ButtonLink>
      </div>
      <ul className="product-grid product-grid-full">
        {pieces.map((product) => <li key={product.id} data-reveal="deal"><ProductTile product={product} /></li>)}
        <Filler count={pieces.length} />
      </ul>
      {pieces.some((product) => product.sample) && <p className="text-muted caption mt-8">{sampleNote}</p>}
    </section>
  );
}
