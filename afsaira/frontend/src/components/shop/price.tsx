import { formatRupees } from "@/shared/format";
import { availability, availabilityWords, type Product } from "@/shared/shop/product";

/** The price, or plainly that there is none yet. */
export function Price({ product, className = "" }: { product: Product; className?: string }) {
  const { price, salePrice } = product;
  if (price === null || product.sample) return <span className={`text-muted ${className}`}>{product.sample ? "Price to be added" : "Price on request"}</span>;
  if (salePrice === null) return <span className={`tabular-nums ${className}`}>{formatRupees(price)}</span>;
  return (
    <span className={`tabular-nums ${className}`}>
      <span className="sr-only">Sale price </span><span className="text-accent font-medium">{formatRupees(salePrice)}</span>{" "}
      <span className="sr-only">instead of </span><s className="text-muted ml-1.5">{formatRupees(price)}</s>
    </span>
  );
}

/** Says something only where it matters: that a piece is sold out, on sale or new. */
export function Mark({ product }: { product: Product }) {
  const word = availability(product) === "sold-out" ? availabilityWords["sold-out"] : product.salePrice !== null ? "Sale" : product.isNew ? "New" : null;
  return word && <span className="mark">{word}</span>;
}
