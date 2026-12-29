"use client";

import { Checkbox, Field, SelectField } from "@/components/ui/field";
import { usualSizes } from "@/shared/content/categories";
import { garments, type GarmentId } from "@/shared/content/garments";
import { firstSwatch } from "@/shared/shop/product";
import { useState } from "react";
import { Group, SaveForm, Toggles, useSaveForm } from "./save-form";

export type ProductWords = {
  name: string; text: string; description: string; fabric: string; care: string; categories: string[]; garment: GarmentId;
  price: string; salePrice: string; sizes: string[]; colours: { name: string; swatch: string }[]; featured: boolean; isNew: boolean;
};

const garmentChoices = Object.fromEntries(Object.entries(garments).map(([id, { name }]) => [id, name]));

export type Choice = { value: string; label: string };
type FieldsProps = {
  values: ProductWords; set: (change: Partial<ProductWords>) => void; categories: Choice[];
  /** The message for one field, or for anything inside a group of them. */
  problem: (path: string) => string | undefined;
};

/** Everything about a product except its pictures and its stock. The same for a new product and an old one. */
export function ProductFields({ values, set, categories, problem }: FieldsProps) {
  const [ownSize, setOwnSize] = useState("");
  const sizes = [...usualSizes, ...values.sizes.filter((size) => !(usualSizes as readonly string[]).includes(size))];
  const field = (name: "name" | "text" | "description" | "fabric" | "care" | "price" | "salePrice") => ({ name, id: `product-${name}`, value: values[name], error: problem(name), onChange: (value: string) => set({ [name]: value }) });
  const addSize = () => {
    const size = ownSize.trim();
    if (size && !values.sizes.includes(size)) set({ sizes: [...values.sizes, size] });
    setOwnSize("");
  };
  const colour = (i: number, change: Partial<ProductWords["colours"][number]>) => set({ colours: values.colours.map((each, n) => (n === i ? { ...each, ...change } : each)) });

  return (
    <>
      <Field {...field("name")} label="Name" maxLength={60} />
      <Field {...field("text")} label="One line for the shop" hint="Shown under the name in lists." maxLength={200} />
      <Field {...field("description")} label="Description" optional rows={5} maxLength={2000} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field {...field("fabric")} label="Fabric" optional rows={3} maxLength={500} />
        <Field {...field("care")} label="Care" optional rows={3} maxLength={500} />
      </div>
      <Group legend="Categories" hint="Where visitors find it. Choose as many as fit." problem={problem("categories")}>
        <Toggles options={categories} chosen={values.categories} onChange={(chosen) => set({ categories: chosen })} />
      </Group>
      <SelectField name="garment" label="Kind of garment" value={values.garment} options={garmentChoices} error={problem("garment")} onChange={(garment) => set({ garment: garment as GarmentId })} className="max-w-xs" />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field {...field("price")} label="Price in rupees" hint="Leave empty to show it as made to order." optional inputMode="numeric" maxLength={12} />
        <Field {...field("salePrice")} label="Sale price in rupees" hint="Lower than the price. The price is then crossed out." optional inputMode="numeric" maxLength={12} />
      </div>
      <Group legend="Sizes" hint="Only sizes that you really offer. Without a size, it can only be made to order." problem={problem("sizes")}>
        <Toggles options={sizes.map((size) => ({ value: size, label: size }))} chosen={values.sizes} onChange={(chosen) => set({ sizes: sizes.filter((size) => chosen.includes(size)) })} />
        <div className="mt-4 flex max-w-sm items-end gap-4">
          <Field
            name="own-size" label="Another size" value={ownSize} onChange={setOwnSize} maxLength={20} placeholder="Such as 6 to 7 years" className="grow"
          />
          <button type="button" onClick={addSize} className="min-h-12 cursor-pointer font-medium"><span className="stitch-link" data-on="">Add</span></button>
        </div>
      </Group>
      <Group legend="Colours" hint="Only needed when it comes in more than one colour." problem={problem("colours")}>
        <ul className="grid gap-3">
          {values.colours.map(({ name, swatch }, i) => (
            <li key={i} className="flex items-end gap-4">
              <Field id={`colour-${i}`} name={`colour-${i}`} label={`Colour ${i + 1}`} value={name} error={problem(`colours.${i}.name`)} onChange={(value) => colour(i, { name: value })} maxLength={30} className="grow" />
              <input type="color" value={swatch} onChange={(event) => colour(i, { swatch: event.target.value })} aria-label={`Shade of colour ${i + 1}`} className="swatch-input" />
              <button type="button" onClick={() => set({ colours: values.colours.filter((_, n) => n !== i) })} className="text-muted min-h-12 cursor-pointer"><span className="stitch-link" data-on="">Remove<span className="sr-only"> {name || `colour ${i + 1}`}</span></span></button>
            </li>
          ))}
        </ul>
        {values.colours.length < 12 && <button type="button" onClick={() => set({ colours: [...values.colours, { name: "", swatch: firstSwatch }] })} className="min-h-11 cursor-pointer font-medium"><span className="stitch-link" data-on="">Add a colour</span></button>}
      </Group>
      <Group legend="Where it stands out">
        <div className="grid gap-3">
          <Checkbox id="featured" checked={values.featured} onChange={(featured) => set({ featured })}>Featured on the homepage</Checkbox>
          <Checkbox id="is-new" checked={values.isNew} onChange={(isNew) => set({ isNew })}>Listed under New Arrivals</Checkbox>
        </div>
      </Group>
    </>
  );
}

export function ProductForm({ item, start, categories }: { item: string; start: ProductWords; categories: Choice[] }) {
  const { form, values, set, save, busy, saved, errors, problem } = useSaveForm({ method: "PUT", path: `/products/${item}` }, start);
  return (
    <SaveForm form={form} busy={busy} saved={saved} error={errors.form} submit="Save the details" onSave={() => save(values)}>
      <ProductFields values={values} set={set} categories={categories} problem={problem} />
    </SaveForm>
  );
}
