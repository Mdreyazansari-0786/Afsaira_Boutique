"use client";

import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { TextButton } from "@/components/ui/text-link";
import type { Product } from "@/lib/shop/product";
import { useWishes } from "./bag-store";
import { ProductTile } from "./product-tile";
import { useShop } from "./use-shop";

/** `samples` are the stand-ins the shop shows while it has nothing of its own. */
export function WishlistView({ samples }: { samples: Product[] }) {
  const wishes = useWishes();
  const own = wishes.filter((id) => !samples.some((sample) => sample.id === id));
  const shop = useShop(own, own.length > 0);
  if (!wishes.length) return <EmptyState title="Nothing kept yet" text="Press the heart on a piece to keep it here, on this device."><ButtonLink href="/shop">Explore the shop</ButtonLink></EmptyState>;
  const kept = wishes.flatMap((id) => samples.find((sample) => sample.id === id) ?? shop.products.get(id) ?? []);
  return (
    <>
      {own.length > 0 && (shop.state === "failed" || shop.state === "closed") && <Notice className="mb-10">We could not reach the shop just now. <TextButton onClick={shop.reload}>Try again</TextButton></Notice>}
      {shop.state === "ready" && kept.length < wishes.length && <Notice className="mb-10">Some pieces that you kept are no longer in the shop.</Notice>}
      <ul className="shop-grid" aria-live="polite">
        {kept.map((product) => <li key={product.id}><ProductTile product={product} level="h2" sizes="(min-width: 64rem) 30vw, 47vw" /></li>)}
      </ul>
    </>
  );
}
