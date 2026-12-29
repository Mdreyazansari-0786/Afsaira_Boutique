"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useDeferredValue, useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { SearchIcon } from "@/components/ui/icons";
import { TextLink } from "@/components/ui/text-link";
import { choose, readChoices, sizesOf, sorts, writeChoices, type Choices, type Sort } from "@/lib/shop/filter";
import { inCategory, type Product } from "@/shared/shop/product";
import { ProductTile } from "./product-tile";

type Props = { products: (Product & { filed?: string[] })[]; category: string | null; categories: { id: string; name: string }[] };

const plain = readChoices(new URLSearchParams());

/** Searching, choosing and ordering. The choices live in the address, so a view can be shared and the back button works. */
function Body({ products, category, categories, choices, change }: Props & { choices: Choices; change: (next: Partial<Choices>) => void }) {
  const id = useId();
  const inside = category ? products.filter((product) => inCategory(product, category)) : products;
  const sizes = sizesOf(inside);
  const shown = useDeferredValue(choose(products, choices, category));
  const priced = inside.some((product) => product.price !== null);
  const chosen = Boolean(choices.search || choices.sizes.length || choices.available);
  const clear = () => change({ search: "", sizes: [], available: false });

  return (
    <>
      <nav aria-label="Categories" className="shop-rail">
        <ul>
          {[{ id: null, name: "Everything" }, ...categories].map(({ id: key, name }) => (
            <li key={key ?? "all"}>
              <Link href={key ? `/shop/${key}` : "/shop"} aria-current={key === category ? "page" : undefined} className="rail-link">{name}</Link>
            </li>
          ))}
        </ul>
      </nav>

      <form role="search" onSubmit={(event) => event.preventDefault()} className="shop-tools">
        <label className="shop-search scroll-mt-28">
          <span className="sr-only">Search the shop</span>
          <SearchIcon />
          <input id="search" type="search" name="q" value={choices.search} maxLength={60} placeholder="Search by name, colour or fabric" onChange={(event) => change({ search: event.target.value })} />
        </label>
        {sizes.length > 0 && (
          <fieldset className="flex flex-wrap items-center gap-2">
            <legend className="sr-only">Size</legend>
            {sizes.map((size) => (
              <label key={size} className="size size-small">
                <input
                  type="checkbox" checked={choices.sizes.includes(size)}
                  onChange={(event) => change({ sizes: event.target.checked ? [...choices.sizes, size] : choices.sizes.filter((other) => other !== size) })}
                />
                <span>{size}</span>
              </label>
            ))}
          </fieldset>
        )}
        {priced && (
          <label className="caption flex min-h-11 cursor-pointer items-center gap-2.5">
            <input type="checkbox" checked={choices.available} onChange={(event) => change({ available: event.target.checked })} className="tick" />In stock only
          </label>
        )}
        <div className="shop-sort">
          <label htmlFor={`${id}-sort`} className="text-muted">Order</label>
          <select id={`${id}-sort`} value={choices.sort} onChange={(event) => change({ sort: event.target.value as Sort })}>
            {Object.entries(sorts).filter(([key]) => priced || (key !== "low" && key !== "high")).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </div>
      </form>

      <p role="status" className="text-muted caption mt-6">
        {shown.length === 1 ? "1 piece" : `${shown.length} pieces`}{choices.search.trim() && ` for “${choices.search.trim()}”`}
      </p>

      {shown.length > 0 ? (
        <ul className="product-grid product-grid-enter mt-6">
          {shown.map((product, i) => (
            <li key={product.id} style={{ "--i": Math.min(i, 8) } as React.CSSProperties}><ProductTile product={product} level="h2" eager={i < 2} /></li>
          ))}
        </ul>
      ) : (
        <div className="framed mt-8">
          <h2 className="display-3">{chosen ? "Nothing matches that yet" : "Nothing here yet"}</h2>
          <p className="text-muted mt-3 max-w-[52ch]">{chosen ? "Try fewer choices, or have it made: tell us what you have in mind and we will stitch it for you." : "New pieces will appear here. Until then, we can make one for you."}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3">
            {chosen && <Button size="small" onClick={clear}>Clear the choices</Button>}
            <TextLink href="/custom-stitching">Book custom stitching</TextLink>
          </div>
        </div>
      )}
    </>
  );
}

function Live(props: Props) {
  const params = useSearchParams();
  const address = params.toString();
  const [choices, setChoices] = useState(() => readChoices(params));
  // The back button changes the address without us
  const [seen, setSeen] = useState(address);
  if (seen !== address) {
    setSeen(address);
    if (address !== writeChoices(choices)) setChoices(readChoices(params));
  }
  const next = writeChoices(choices);
  // From the search button in the header
  useEffect(() => {
    const focus = () => window.location.hash === "#search" && document.getElementById("search")?.focus();
    focus();
    window.addEventListener("hashchange", focus);
    return () => window.removeEventListener("hashchange", focus);
  }, []);
  useEffect(() => {
    if (next === address) return;
    const timer = window.setTimeout(() => window.history.replaceState(null, "", `${window.location.pathname}${next && `?${next}`}`), 250);
    return () => window.clearTimeout(timer);
  }, [next, address]);
  return <Body {...props} choices={choices} change={(part) => setChoices((now) => ({ ...now, ...part }))} />;
}

/** The finished page already holds every piece; the choices in the address follow once it runs. */
export function ShopView(props: Props) {
  return <Suspense fallback={<Body {...props} choices={plain} change={() => {}} />}><Live {...props} /></Suspense>;
}
