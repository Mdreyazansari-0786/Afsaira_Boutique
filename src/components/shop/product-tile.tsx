import Link from "next/link";
import { Photo } from "@/components/ui/photo";
import type { Product } from "@/lib/shop/product";
import { Mark, Price } from "./price";
import { WishButton } from "./wish-button";

type Props = {
  product: Product; sizes: string; level?: "h2" | "h3"; eager?: boolean; shape?: string; className?: string; style?: React.CSSProperties;
};

/** One piece in the shop. Pointing at it shows its next photograph. */
export function ProductTile({ product, sizes, level: Title = "h3", eager, shape = "aspect-3/4", className = "", style }: Props) {
  const [front, next] = product.pictures;
  return (
    <article className={`tile ${className}`} style={style}>
      <div data-tilt="card" className={`tile-photo ${shape}`}>
        <Photo photo={front} alt="" fill blur sizes={sizes} preload={eager} className="tile-front" style={{ objectPosition: front.position }} />
        {next && <Photo photo={next} alt="" fill sizes={sizes} className="tile-next" style={{ objectPosition: next.position }} />}
        <Mark product={product} />
      </div>
      <div className="tile-words">
        <Title className="tile-name">
          <Link href={`/product/${product.slug}`} className="after:absolute after:inset-0 after:z-1">{product.name}</Link>
        </Title>
        <p className="caption mt-1"><Price product={product} /></p>
      </div>
      <WishButton id={product.id} name={product.name} className="tile-wish" />
    </article>
  );
}
