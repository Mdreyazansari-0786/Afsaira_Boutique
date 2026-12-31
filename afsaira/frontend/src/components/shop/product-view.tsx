"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { TextLink } from "@/components/ui/text-link";
import { MOST_LINES } from "@/shared/shop/bag";
import { availability, MOST_OF_ONE, piecesLeft, type Product } from "@/shared/shop/product";
import { addToBag, openBag, readBag } from "./bag-store";
import { Price } from "./price";
import { ProductGallery } from "./product-gallery";
import { Stepper } from "./stepper";
import { useShop } from "./use-shop";
import { WishButton } from "./wish-button";

const states = {
  "in-stock": "In stock", "sold-out": "Sold out for now. We can make one for you.", "made-to-order": "Made to order. Tell us what you would like, and we send you a price.",
  sample: "A sample photograph, shown until AFSAIRA’s own pieces are here. It cannot be bought, but we can stitch something like it.",
} as const;

/** Choosing colour, size and number, and putting the piece in the bag. */
export function ProductView({ product: printed, head, children }: { product: Product; head: React.ReactNode; children?: React.ReactNode }) {
  const router = useRouter();
  // The page is kept ready-made, so what is left is asked for again when it opens
  const shop = useShop(printed.sample ? [] : [printed.id], !printed.sample);
  const product = shop.products.get(printed.id) ?? printed;
  const gone = shop.state === "ready" && !printed.sample && !shop.products.has(printed.id);
  const { sizes, colours } = product;
  const [colour, setColour] = useState<string | null>(colours[0]?.id ?? null);
  const [size, setSize] = useState<string | null>(sizes.length === 1 ? (sizes[0] ?? null) : null);
  const [count, setCount] = useState(1);
  const [problem, setProblem] = useState("");
  const chooser = useRef<HTMLFieldSetElement>(null);

  const state = gone ? "sold-out" : availability(product);
  const selling = state === "in-stock";
  const forSale = state === "sample" && process.env.NODE_ENV === "development" && !product.categories.includes("girls");
  const pictures = product.pictures.filter((picture) => !colour || !picture.colour || picture.colour === colour);
  const left = size === null ? null : piecesLeft(product, size, colour);
  const most = Math.min(MOST_OF_ONE, left ?? MOST_OF_ONE);
  const closed = shop.state === "ready" && shop.terms?.open === false;

  const put = (then: () => void) => {
    if (size === null) {
      setProblem("Choose a size first.");
      return chooser.current?.querySelector("input")?.focus();
    }
    if (!left) return setProblem("This size is sold out in this colour.");
    const inBag = readBag().find((line) => line.product === product.id && line.size === size && line.colour === colour)?.quantity ?? 0;
    if (inBag >= most) return setProblem(inBag === left ? "Every piece we have is already in your bag." : `You can order up to ${MOST_OF_ONE} of one piece.`);
    if (!addToBag({ product: product.id, size, colour, quantity: count }, left)) return setProblem(`Your bag is full. One order can hold ${MOST_LINES} different pieces.`);
    setProblem("");
    then();
  };

  return (
    <div className="product wrap">
      <ProductGallery key={colour} pictures={pictures.length ? pictures : product.pictures} name={product.name} />
      <div className="product-words">
        {head}
        <p className="mt-6 text-xl"><Price product={product} /></p>
        {product.price !== null && selling && <p className="text-muted caption mt-1">Delivery is added at checkout.</p>}

        {selling && (
          <>
            {colours.length > 0 && (
              <fieldset className="mt-9">
                <legend className="caption">Colour: <span className="font-medium">{colours.find((c) => c.id === colour)?.name}</span></legend>
                <div className="mt-3 flex flex-wrap gap-3">
                  {colours.map((c) => (
                    <label key={c.id} className="swatch" style={{ "--swatch": c.swatch } as React.CSSProperties}>
                      <input type="radio" name="colour" checked={c.id === colour} onChange={() => { setColour(c.id); setCount(1); setProblem(""); }} /><span className="sr-only">{c.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <fieldset ref={chooser} className="mt-8" aria-describedby="buy-problem">
              <legend className="caption">Size{size && <>: <span className="font-medium">{size}</span></>}</legend>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {sizes.map((name) => {
                  const none = piecesLeft(product, name, colour) === 0;
                  return (
                    <label key={name} className="size">
                      <input type="radio" name="size" checked={name === size} disabled={none} onChange={() => { setSize(name); setCount(1); setProblem(""); }} />
                      <span>{name}{none && <span className="sr-only">, sold out</span>}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Stepper value={Math.min(count, Math.max(1, most))} most={Math.max(1, most)} label="Quantity" onChange={setCount} />
              {/* Said only when it is true and helps to decide */}
              <p className="text-muted caption" aria-live="polite">{left !== null && left > 0 && left <= 3 ? `${left === 1 ? "The last one" : `${left} left`} in this size` : ""}</p>
            </div>
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              <Button onClick={() => put(openBag)} disabled={closed}>Add to bag</Button>
              <Button variant="outline" onClick={() => put(() => router.push("/checkout"))} disabled={closed}>Buy now</Button>
            </div>
            <p id="buy-problem" role="alert" className="text-problem mt-3 font-medium empty:hidden">{problem}</p>
            {closed && <Notice className="mt-6">Online orders are not open yet. You can put pieces in your wishlist, or ask us about them.</Notice>}
          </>
        )}

        {!selling && (
          <>
            <Notice className="mt-7">{gone ? "This piece is no longer in the shop. We can make one like it for you." : states[state]}</Notice>
            {/* Seen only on the computer where the website is being built */}
            {forSale && (
              <Notice className="mt-4">
                <p>For AFSAIRA: this piece has no price yet, so nobody can order it. Give it one, and the bag and the checkout open for it.</p>
                <ButtonLink href={`/admin/products/samples/${product.id}`} size="small" className="mt-4">Put it on sale</ButtonLink>
              </Notice>
            )}
            <ButtonLink href={`/custom-stitching?idea=${product.id}&garment=${product.garment}`} variant={forSale ? "outline" : undefined} className="mt-7 w-full sm:w-auto">Have one made for you</ButtonLink>
          </>
        )}
        <div className="border-line mt-8 flex flex-wrap items-center gap-x-6 gap-y-1 border-t pt-4">
          <WishButton id={product.id} name={product.name} words />
          {selling && <TextLink href={`/custom-stitching?idea=${product.id}&garment=${product.garment}`}>Have it made in your own fit</TextLink>}
        </div>
        {children}
      </div>
    </div>
  );
}
