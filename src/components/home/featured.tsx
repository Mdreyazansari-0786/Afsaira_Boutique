import { ProductTile } from "@/components/shop/product-tile";
import { TextLink } from "@/components/ui/text-link";
import { featured, sampleNote } from "@/content/home";
import { productsForVisitors } from "@/lib/server/showcase";

/** Three or six pieces that staff marked as featured: one large with two beside it, and then the other way round. */
export async function Featured() {
  const all = await productsForVisitors();
  const marked = all.filter((product) => product.featured);
  const pieces = marked.length ? marked : all;
  const [first, ...rest] = pieces.slice(0, pieces.length < 6 ? 3 : 6);
  if (!first) return null;
  return (
    <section className="wrap py-section">
      <div className="featured">
        <div data-reveal className="featured-lead"><ProductTile product={first} sizes="(min-width: 64rem) 46vw, 92vw" shape="aspect-4/5" /></div>
        <div className="featured-words">
          <h2 data-lines className="display-2">{featured.title}</h2>
          <p data-reveal className="text-muted lead mt-4 max-w-[30ch]">{featured.text}</p>
          <TextLink href={featured.link.href} className="mt-3">{featured.link.label}</TextLink>
        </div>
        {rest.map((product, i) => (
          <div key={product.id} data-reveal className={i === 4 ? "featured-last" : "featured-piece"}>
            <ProductTile product={product} sizes={i === 4 ? "(min-width: 64rem) 46vw, 92vw" : "(min-width: 64rem) 23vw, 46vw"} shape={i === 4 ? "aspect-4/5" : undefined} />
          </div>
        ))}
      </div>
      {first.sample && <p className="text-muted caption mt-12">{sampleNote}</p>}
    </section>
  );
}
