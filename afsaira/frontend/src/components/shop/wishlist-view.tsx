"use client";

import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { TextButton } from "@/components/ui/text-link";
import type { Product } from "@/shared/shop/product";
import { forgetWishes, useWishes } from "./bag-store";
import { ProductTile } from "./product-tile";

/** The pieces kept on this device. `products` is the whole shop and comes with the page, so they stand there at once. */
export function WishlistView({ products }: { products: Product[] }) {
  const wishes = useWishes();
  const kept = wishes.flatMap((id) => products.find((product) => product.id === id) ?? []);
  const gone = wishes.filter((id) => !kept.some((product) => product.id === id));
  return (
    <>
      {gone.length > 0 && <Notice className="mb-10">{gone.length === 1 ? "One piece that you kept is" : `${gone.length} pieces that you kept are`} no longer in the shop. <TextButton onClick={() => forgetWishes(gone)}>Clear {gone.length === 1 ? "it" : "them"}</TextButton></Notice>}
      {kept.length ? (
        <ul className="product-grid product-grid-enter" aria-live="polite">
          {kept.map((product) => <li key={product.id}><ProductTile product={product} level="h2" /></li>)}
        </ul>
      ) : (
        <EmptyState title="Nothing kept yet" text="Press the heart on a piece to keep it here, on this device."><ButtonLink href="/shop">Explore the shop</ButtonLink></EmptyState>
      )}
    </>
  );
}
