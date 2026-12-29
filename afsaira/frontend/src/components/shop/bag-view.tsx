"use client";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { TextButton, TextLink } from "@/components/ui/text-link";
import { Shape, Waiting } from "@/components/ui/waiting";
import { formatRupees } from "@/shared/format";
import { priceLines, totals, type Terms } from "@/shared/shop/bag";
import { BagLines } from "./bag-lines";
import { useBag } from "./bag-store";
import { useShop } from "./use-shop";

export function Sums({ subtotal, delivery, total, terms }: ReturnType<typeof totals> & { terms: Terms }) {
  return (
    <dl className="sums">
      <div><dt>Pieces</dt><dd>{formatRupees(subtotal)}</dd></div>
      <div><dt>Delivery</dt><dd>{delivery ? formatRupees(delivery) : "Free"}</dd></div>
      <div className="sums-total"><dt>Total</dt><dd>{formatRupees(total)}</dd></div>
      {terms.freeFrom !== null && delivery > 0 && <p className="text-muted caption">Delivery is free from {formatRupees(terms.freeFrom)}.</p>}
    </dl>
  );
}

export function BagView() {
  const lines = useBag();
  const shop = useShop(lines.map((line) => line.product));
  if (!lines.length) {
    return <EmptyState title="Your bag is empty" text="Pieces that you choose in the shop wait here, on this device."><ButtonLink href="/shop">Explore the shop</ButtonLink></EmptyState>;
  }
  if (shop.state === "loading") return <Waiting label="Loading your bag"><div className="grid gap-6 lg:max-w-2xl"><Shape className="h-36" /><Shape className="h-36" /></div></Waiting>;
  if (!shop.terms) {
    return (
      <Notice>
        {shop.state === "closed" ? "The shop is not connected yet, so prices cannot be shown. " : "We could not reach the shop just now. Your bag is still here. "}
        <TextButton onClick={shop.reload}>Try again</TextButton>
      </Notice>
    );
  }
  const priced = priceLines(lines, shop.products);
  const sum = totals(priced, shop.terms);
  const trouble = priced.some((line) => line.trouble);
  return (
    <div className="grid gap-x-column gap-y-14 lg:grid-cols-12">
      <div className="lg:col-span-7"><BagLines lines={priced} /></div>
      <div className="lg:col-span-4 lg:col-start-9">
        <div className="lg:sticky lg:top-28">
          <Sums {...sum} terms={shop.terms} />
          {trouble && <Notice className="mt-6">Please change or remove the marked pieces first.</Notice>}
          {!shop.terms.open && <Notice className="mt-6">Online orders are not open yet.</Notice>}
          {shop.terms.open && !trouble && <ButtonLink href="/checkout" className="mt-7 w-full">Go to checkout</ButtonLink>}
          <TextLink href="/shop" className="mt-3">Continue shopping</TextLink>
        </div>
      </div>
    </div>
  );
}
