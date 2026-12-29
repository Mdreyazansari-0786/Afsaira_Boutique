"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { focusFirstError, send } from "@/components/account/send";
import { shrinkPicture } from "@/components/stitching/shrink-picture";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Problem, SelectField } from "@/components/ui/field";
import { pictureLimits } from "@/shared/enquiry/options";
import { colourId, variantKey, views } from "@/shared/shop/product";
import { ProductFields, type Choice, type ProductWords } from "./product-form";
import { explainToStaff, refreshWebsite } from "./use-action";

const MOST = 12;
type Shot = { id: string; blob: Blob; url: string; view: string; colour: string; alt: string };
const empty: ProductWords = { name: "", text: "", description: "", fabric: "", care: "", categories: [], garment: "kurti", price: "", salePrice: "", sizes: [], colours: [], featured: false, isNew: true };
const viewInTurn = ["front", "back", "detail"];

/** Pictures, words, price and stock, sent together. The server saves all of it or nothing. */
export function NewProductForm({ categories }: { categories: Choice[] }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const id = useRef("");
  const urls = useRef<string[]>([]);
  const [values, setValues] = useState(empty);
  const [shots, setShots] = useState<Shot[]>([]);
  const [stock, setStock] = useState<Record<string, string>>({});
  const [published, setPublished] = useState(false);
  const [permission, setPermission] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"" | "reading" | "sending" | "saved">("");
  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  const colours = values.colours.filter(({ name }) => name.trim().length > 1).map(({ name }) => ({ id: colourId(name), name: name.trim() }));
  const variants = values.sizes.flatMap((size) => (colours.length ? colours : [null]).map((colour) => ({ key: variantKey(size, colour?.id ?? null), label: [size, colour?.name].filter(Boolean).join(", ") })));
  const problem = (path: string) => errors[`details.${path}`] ?? Object.entries(errors).find(([name]) => name.startsWith(`details.${path}.`))?.[1];
  const change = (shot: string, to: Partial<Shot>) => setShots((now) => now.map((one) => (one.id === shot ? { ...one, ...to } : one)));

  const add = async (files: File[]) => {
    setState("reading");
    setErrors({});
    const added: Shot[] = [];
    let wrong = files.length > MOST - shots.length ? `A product can have ${MOST} pictures. The rest were left out.` : "";
    for (const file of files.slice(0, MOST - shots.length)) {
      const blob = await shrinkPicture(file);
      if (!blob) {
        wrong = `${file.name} could not be opened. Try a JPG or PNG.`;
        continue;
      }
      const url = URL.createObjectURL(blob);
      urls.current.push(url);
      added.push({ id: crypto.randomUUID(), blob, url, view: viewInTurn[shots.length + added.length] ?? "other", colour: "", alt: "" });
    }
    setShots((now) => [...now, ...added]);
    setErrors(wrong ? { pictures: wrong } : {});
    setState("");
  };

  const submit = async () => {
    const early: Record<string, string> = {};
    if (!shots.length) early.pictures = "Add at least one picture.";
    if (!permission) early.permission = "Please confirm this first.";
    if (Object.keys(early).length) {
      setErrors(early);
      return focusFirstError(form.current);
    }
    setState("sending");
    setErrors({});
    // The same id for another try, so a lost answer never makes the product twice
    id.current ||= crypto.randomUUID();
    const body = new FormData();
    body.set("details", JSON.stringify({
      id: id.current, permission, published, details: values,
      stock: Object.fromEntries(variants.map(({ key }) => [key, stock[key]?.trim() || "0"])),
      pictures: shots.map((shot) => ({ id: shot.id, view: shot.view, colour: colours.some((c) => c.id === shot.colour) ? shot.colour : "", alt: shot.alt })),
    }));
    for (const shot of shots) body.append("pictures", shot.blob, `${shot.id}.jpg`);
    const result = await send("/products", "POST", body, 180_000);
    if (result.ok) {
      setState("saved");
      await refreshWebsite();
      return router.push(`/admin/products/${result.data.id as string}`);
    }
    setState("");
    setErrors({ ...result.errors, form: explainToStaff(result) });
    focusFirstError(form.current);
  };
  const busy = state !== "";

  return (
    <form
      ref={form} noValidate className="mt-10 grid gap-x-16 gap-y-14 xl:grid-cols-[1.5fr_1fr]"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) void submit();
      }}
    >
      <section className="border-line border-t pt-8 xl:col-span-2" data-invalid={errors.pictures ? "" : undefined} tabIndex={errors.pictures ? -1 : undefined}>
        <h2 className="admin-heading mb-2">Pictures</h2>
        <p className="text-muted mb-6 max-w-[62ch]">The first picture stands in every list, and the second appears when somebody points at it. Real photographs of this piece: front, back and a detail.</p>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 xl:grid-cols-5">
          {shots.map((shot, i) => (
            <li key={shot.id} className="grid content-start gap-4">
              {/* A preview from this computer, so there is nothing for next/image to optimise */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={shot.url} alt={`Picture ${i + 1}`} className="aspect-4/5 w-full object-cover" />
              <SelectField id={`view-${shot.id}`} name={`view-${shot.id}`} label="What it shows" value={shot.view} options={{ ...views }} onChange={(view) => change(shot.id, { view })} />
              {colours.length > 0 && <SelectField id={`colour-${shot.id}`} name={`colour-${shot.id}`} label="Colour" value={shot.colour} options={{ "": "Every colour", ...Object.fromEntries(colours.map((c) => [c.id, c.name])) }} onChange={(colour) => change(shot.id, { colour })} />}
              <Field id={`alt-${shot.id}`} name={`alt-${shot.id}`} label="Describe it for people who cannot see it" optional value={shot.alt} maxLength={120} onChange={(alt) => change(shot.id, { alt })} />
              <button type="button" disabled={busy} onClick={() => setShots((now) => now.filter((one) => one.id !== shot.id))} className="text-muted min-h-11 cursor-pointer justify-self-start"><span className="stitch-link" data-on="">Remove<span className="sr-only"> picture {i + 1}</span></span></button>
            </li>
          ))}
          {shots.length < MOST && (
            <li>
              <label className="add-picture relative aspect-4/5 !h-auto overflow-hidden">
                <input
                  type="file" multiple accept={pictureLimits.types.join(",")} className="sr-only" disabled={busy}
                  onChange={(event) => {
                    const files = [...(event.target.files ?? [])];
                    event.target.value = "";
                    if (files.length) void add(files);
                  }}
                />
                {state === "reading" ? "Preparing…" : shots.length ? "Add more" : "Choose pictures"}
              </label>
            </li>
          )}
        </ul>
        <Problem name="pictures" message={errors.pictures} />
      </section>

      <section className="border-line grid max-w-2xl content-start gap-7 border-t pt-8">
        <h2 className="admin-heading">Details</h2>
        <ProductFields values={values} set={(to) => { setValues((now) => ({ ...now, ...to })); setErrors({}); }} categories={categories} problem={problem} />
      </section>

      <div className="grid content-start gap-14">
        <section className="border-line border-t pt-8">
          <h2 className="admin-heading mb-3">Stock</h2>
          {variants.length === 0 ? <p className="max-w-[48ch]">Choose the sizes first. Then you can say how many pieces of each you have.</p> : (
            <>
              <p className="text-muted mb-5 max-w-[48ch]">Only pieces that are really there. Each order takes its pieces away by itself.</p>
              <ul className="grid gap-3">
                {variants.map(({ key, label }) => (
                  <li key={key} className="flex items-center justify-between gap-5">
                    <label htmlFor={`stock-${key}`}>{label}</label>
                    <span className="w-24">
                      <input id={`stock-${key}`} className="field" inputMode="numeric" maxLength={4} placeholder="0" value={stock[key] ?? ""} aria-invalid={errors[`stock.${key}`] ? true : undefined} onChange={(event) => { setStock((now) => ({ ...now, [key]: event.target.value })); setErrors({}); }} />
                      <Problem name={`stock-${key}`} message={errors[`stock.${key}`]} />
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
        <section className="border-line grid gap-5 border-t pt-8">
          <h2 className="admin-heading">Save</h2>
          <Checkbox name="published" checked={published} onChange={setPublished}>Put it on the website straight away. Leave this empty to look at it first.</Checkbox>
          <Checkbox name="permission" checked={permission} error={errors.permission} onChange={(on) => { setPermission(on); setErrors({}); }}>AFSAIRA made this and may use the pictures. Any adult in them has agreed to be shown here, and they show no child.</Checkbox>
          <div>
            <Button type="submit" busy={busy}>{state === "sending" ? "Saving the product…" : state === "saved" ? "Saved. Opening it…" : "Save the product"}</Button>
            <div role="alert"><Problem name="form" message={errors.form} /></div>
          </div>
        </section>
      </div>
    </form>
  );
}
