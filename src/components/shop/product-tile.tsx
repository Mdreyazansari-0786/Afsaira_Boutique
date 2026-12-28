import Link from "next/link";
import { ArrowIcon } from "@/components/ui/icons";
import { Photo } from "@/components/ui/photo";
import { categories } from "@/content/categories";
import type { Product } from "@/lib/shop/product";
import { Mark, Price } from "./price";
import { WishButton } from "./wish-button";

/** The one width of a card, wherever it stands. It goes with .product-grid in styles/shop.css. */
const sizes = "(min-width: 96rem) 21rem, (min-width: 64rem) 22vw, (min-width: 48rem) 30vw, 46vw";

/**
 * One piece in the shop: the same card, in the same size, on every page. It leans
 * towards the mouse with its words and heart in front of the photograph, and
 * pointing at it shows the next photograph.
 */
export function ProductTile({ product, level: Title = "h3", eager }: { product: Product; level?: "h2" | "h3"; eager?: boolean }) {
  const [front, next] = product.pictures;
  const kind = product.categories[0];
  return (
    <article data-tilt="card" className="tile">
      <div className="tile-photo">
        <Photo photo={front} alt="" fill blur sizes={sizes} preload={eager} className="tile-front" style={{ objectPosition: front.position }} />
        {next && <Photo photo={next} alt="" fill sizes={sizes} className="tile-next" style={{ objectPosition: next.position }} />}
        <Mark product={product} />
        <span aria-hidden="true" className="tile-look">View this piece</span>
      </div>
      <div className="tile-words">
        {kind && <p className="tile-kind">{categories[kind].name}</p>}
        <Title className="tile-name">
          <Link href={`/product/${product.slug}`} className="after:absolute after:inset-0 after:z-1">{product.name}</Link>
        </Title>
        <p className="tile-price">
          <Price product={product} />
          {product.colours.length > 1 && (
            <span className="tile-colours"><span className="sr-only">{product.colours.length} colours</span>{product.colours.slice(0, 4).map((c) => <i key={c.id} aria-hidden="true" style={{ background: c.swatch }} />)}</span>
          )}
          <ArrowIcon className="tile-arrow size-5" />
        </p>
      </div>
      <WishButton id={product.id} name={product.name} className="tile-wish" />
    </article>
  );
}
