"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { focusFirstError, send } from "@/components/account/send";
import { shrinkPicture } from "@/components/stitching/shrink-picture";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Problem } from "@/components/ui/field";
import { Photo } from "@/components/ui/photo";
import { TextLink } from "@/components/ui/text-link";
import { usualSizes } from "@/shared/content/categories";
import type { Settings } from "@/shared/settings";
import { variantKey, type Product } from "@/shared/shop/product";
import { Group, Toggles } from "./save-form";
import { explainToStaff, refreshWebsite } from "./use-action";

const whole = (text: string, most: number) => (/^\d{1,6}$/.test(text.trim()) && Number(text) >= 1 && Number(text) <= most ? Number(text) : null);

type Props = {
  samples: Product[];
  /** For a page about one piece: where it is shown, and the shop's settings if nobody can order yet and this person may change that. */
  one?: { page: string; shop: Settings["shop"] | null };
};

/**
 * Puts sample pieces on sale, so that the way from the shop to a finished order
 * can be tried before AFSAIRA's own pieces are photographed. Prices and stock are
 * the owner's. Each piece is an ordinary product, marked as a trial.
 */
export function TrialForm({ samples, one }: Props) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  /** The same id for another try, so a lost answer never makes a piece twice. */
  const ids = useRef(new Map<string, string>());
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [sizes, setSizes] = useState<string[]>(["S", "M", "L"]);
  const [each, setEach] = useState(one ? "5" : "");
  const [opening, setOpening] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState("");
  const [saved, setSaved] = useState<string[]>([]);
  const waiting = samples.filter(({ id }) => !saved.includes(id));

  const add = async (sample: Product, price: number, count: number) => {
    const id = ids.current.get(sample.id) ?? crypto.randomUUID();
    ids.current.set(sample.id, id);
    const pictures: { blob: Blob; id: string; view: string; alt: string }[] = [];
    for (const { src, view, alt } of sample.pictures) {
      const file = await fetch(src).then((response) => (response.ok ? response.blob() : null)).catch(() => null);
      const blob = file && (await shrinkPicture(new File([file], "sample.webp", { type: file.type })));
      if (blob) pictures.push({ blob, id: crypto.randomUUID(), view, alt: alt ?? "" });
    }
    if (!pictures.length) return "The photograph could not be opened.";
    const body = new FormData();
    body.set("details", JSON.stringify({
      id, permission: false, trial: true, published: true,
      details: {
        name: sample.name, text: sample.text, description: "", fabric: "", care: "", categories: sample.categories, garment: sample.garment,
        price: String(price), salePrice: "", sizes, colours: [], featured: sample.featured, isNew: sample.isNew,
      },
      stock: Object.fromEntries(sizes.map((size) => [variantKey(size, null), String(count)])),
      pictures: pictures.map(({ id: picture, view, alt }) => ({ id: picture, view, colour: "", alt })),
    }));
    for (const { blob, id: picture } of pictures) body.append("pictures", blob, `${picture}.jpg`);
    const result = await send("/products", "POST", body, 180_000);
    return result.ok ? null : result.code === "no-category" ? "Its category was removed. Add it again under Categories." : (Object.values(result.errors)[0] ?? explainToStaff(result));
  };

  const submit = async () => {
    const count = whole(each, 999);
    const chosen = waiting.filter(({ id }) => prices[id]?.trim());
    const found: Record<string, string> = {};
    for (const { id } of chosen) if (!whole(prices[id] ?? "", 999_999)) found[id] = "Whole rupees only, such as 2499.";
    if (!sizes.length) found.sizes = "Choose at least one size.";
    if (!count) found.each = "Enter a number from 1 to 999.";
    if (!chosen.length) found.form = "Type a price for at least one piece.";
    if (!count || Object.keys(found).length) {
      setErrors(found);
      return focusFirstError(form.current);
    }
    setErrors({});
    let done = 0;
    for (const sample of chosen) {
      setSaving(`Saving ${done + 1} of ${chosen.length}…`);
      const problem = await add(sample, whole(prices[sample.id] ?? "", 999_999) as number, count);
      if (problem) {
        found[sample.id] = problem;
        break;
      }
      done += 1;
      setSaved((now) => [...now, sample.id]);
    }
    if (done && !Object.keys(found).length && one?.shop && opening) {
      setSaving("Opening the shop…");
      const result = await send("/admin/actions", "POST", { action: "settings.shop", ...one.shop, open: true, cod: true });
      if (!result.ok) found.shop = `The piece is on sale, but the shop is still closed. ${explainToStaff(result)}`;
    }
    if (done) await refreshWebsite();
    setSaving("");
    if (found.shop) return setErrors({ form: found.shop });
    if (!Object.keys(found).length) return router.push(one?.page ?? "/admin/products");
    setErrors({ ...found, form: done ? `${done} ${done === 1 ? "piece is" : "pieces are"} on sale. The next one was not saved: see above.` : "Nothing was saved: see above." });
    focusFirstError(form.current);
  };

  return (
    <form
      ref={form} noValidate className="mt-10"
      onSubmit={(event) => {
        event.preventDefault();
        if (!saving) void submit();
      }}
    >
      <div className="border-line grid max-w-3xl gap-8 border-t pt-8">
        <Group legend="Sizes" hint={one ? "You can change them later." : "The same for every piece here. You can change each one later."} problem={errors.sizes}>
          <Toggles options={usualSizes.map((size) => ({ value: size, label: size }))} chosen={sizes} onChange={(chosen) => setSizes(usualSizes.filter((size) => chosen.includes(size)))} />
        </Group>
        <Field name="each" label="How many of each size" inputMode="numeric" maxLength={3} value={each} error={errors.each} onChange={setEach} className="max-w-xs" />
      </div>
      {!one && <><h2 className="admin-heading border-line mt-12 border-t pt-8">Prices</h2>
      <p className="text-muted mt-2 mb-7 max-w-[60ch]">Type a price in rupees for the pieces you want to sell. Leave the others empty.</p></>}
      <ul className={one ? "mt-10 max-w-64" : "grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 xl:grid-cols-5"}>
        {waiting.map((sample) => (
          <li key={sample.id} className="grid grid-rows-[auto_1fr] gap-4">
            <span className="relative block aspect-4/5 overflow-hidden"><Photo photo={sample.pictures[0]} alt="" fill sizes="(min-width: 80rem) 15rem, 45vw" className="object-cover" /></span>
            <Field name={`price-${sample.id}`} label={one ? "Price in rupees" : sample.name} inputMode="numeric" maxLength={6} placeholder={one ? undefined : "Price"} value={prices[sample.id] ?? ""} error={errors[sample.id]} onChange={(price) => { setPrices((now) => ({ ...now, [sample.id]: price })); setErrors({}); }} className="self-end" />
          </li>
        ))}
      </ul>
      <div className="border-line mt-12 border-t pt-8">
        {one?.shop && (
          <div className="mb-8">
            <Checkbox id="open-shop" checked={opening} onChange={setOpening}>Open the shop for orders, with cash on delivery. Nobody can order while this is off. You can change it under Settings.</Checkbox>
          </div>
        )}
        {waiting.length > 0 ? <Button type="submit" busy={saving !== ""}>{saving || (one ? "Put it on sale" : "Put them on sale")}</Button> : <TextLink href="/admin/settings">Open the shop under Settings</TextLink>}
        <div role="alert"><Problem name="form" message={errors.form} /></div>
      </div>
    </form>
  );
}
