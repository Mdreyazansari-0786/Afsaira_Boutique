"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { CloseIcon } from "@/components/ui/icons";
import { TextLink } from "@/components/ui/text-link";
import { formatRupees } from "@/shared/format";
import { priceLines, totals } from "@/shared/shop/bag";
import { BagLines } from "./bag-lines";
import { onOpenBag, useBag } from "./bag-store";
import { useShop } from "./use-shop";

/** Slides in from the right when something is put in the bag. Built on <dialog>, so the browser keeps the keyboard inside. */
export function BagDrawer() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [page, setPage] = useState(pathname);
  const lines = useBag();
  const shop = useShop(lines.map((line) => line.product), open);
  if (page !== pathname) {
    setPage(pathname);
    setOpen(false);
  }

  useEffect(() => onOpenBag(() => setOpen(true)), []);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (open || !element.open) return;
    const timer = window.setTimeout(() => element.close(), 240);
    return () => window.clearTimeout(timer);
  }, [open]);

  const priced = priceLines(lines, shop.products);
  const sum = shop.terms && totals(priced, shop.terms);
  const close = () => setOpen(false);
  return (
    <dialog
      ref={dialog} aria-label="Your bag" data-open={open || undefined} className="drawer"
      onCancel={(event) => { event.preventDefault(); close(); }} onClose={close}
      onClick={(event) => event.target === dialog.current && close()}
    >
      <div className="drawer-panel">
        <div className="flex items-center justify-between">
          <h2 className="display-3">Your bag</h2>
          <IconButton label="Close" onClick={close} className="-mr-3"><CloseIcon /></IconButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto py-4" aria-live="polite">
          {!lines.length ? (
            <p className="text-muted">Your bag is empty.</p>
          ) : shop.state === "loading" ? (
            <p className="text-muted">One moment…</p>
          ) : shop.state === "ready" ? (
            <BagLines lines={priced} onLeave={close} />
          ) : (
            <p className="max-w-[40ch]">{shop.state === "closed" ? "The shop is not connected yet, so prices cannot be shown." : "We could not reach the shop just now. Your bag is still here. Please try again in a moment."}</p>
          )}
        </div>
        <div className="border-line border-t pt-5">
          {lines.length > 0 && sum && <p className="mb-5 flex justify-between"><span>Pieces</span><span className="tabular-nums">{formatRupees(sum.subtotal)}</span></p>}
          {lines.length > 0 ? (
            <div className="grid gap-2">
              <ButtonLink href="/checkout">Checkout</ButtonLink>
              <TextLink href="/bag" onClick={close} className="mx-auto">See the whole bag</TextLink>
            </div>
          ) : <ButtonLink href="/shop" className="w-full">Explore the shop</ButtonLink>}
        </div>
      </div>
    </dialog>
  );
}
