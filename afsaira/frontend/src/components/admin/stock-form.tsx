"use client";

import { useState } from "react";
import { Problem } from "@/components/ui/field";
import { SaveForm, useSaveForm } from "./save-form";

type Row = { key: string; size: string; colour: string | null; count: number };

/** Pieces left for each size and colour. It sends what was on the screen too, so a sale in the meantime is never overwritten. */
export function StockForm({ item, rows }: { item: string; rows: Row[] }) {
  const stored: Record<string, string> = Object.fromEntries(rows.map(({ key, count }) => [key, String(count)]));
  const { form, values, setValues, set, save, busy, saved, errors } = useSaveForm("products.stock", stored);
  // After a sale or a save, the fields show what is stored now
  const latest = JSON.stringify(stored);
  const [shown, setShown] = useState(latest);
  if (latest !== shown) {
    setShown(latest);
    setValues(stored);
  }
  const colours = [...new Set(rows.map((row) => row.colour))];
  const sizes = [...new Set(rows.map((row) => row.size))];
  return (
    <SaveForm form={form} busy={busy} saved={saved} error={errors.form} submit="Save the stock" onSave={() => save({ item, counts: Object.fromEntries(rows.map(({ key, count }) => [key, { seen: count, count: values[key] }])) })}>
      <div className="overflow-x-auto">
        <table className="stock-table">
          <thead><tr><th scope="col">Size</th>{colours.map((colour) => <th key={colour ?? ""} scope="col">{colour ?? "Pieces"}</th>)}</tr></thead>
          <tbody>
            {sizes.map((size) => (
              <tr key={size}>
                <th scope="row">{size}</th>
                {colours.map((colour) => {
                  const row = rows.find((each) => each.size === size && each.colour === colour);
                  if (!row) return <td key={colour ?? ""} />;
                  const error = errors[`counts.${row.key}.count`];
                  return (
                    <td key={row.key}>
                      <input className="field" inputMode="numeric" maxLength={4} value={values[row.key]} onChange={(event) => set({ [row.key]: event.target.value })} aria-label={[size, colour].filter(Boolean).join(", ")} aria-invalid={error ? true : undefined} />
                      <Problem name={row.key} message={error} />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SaveForm>
  );
}
