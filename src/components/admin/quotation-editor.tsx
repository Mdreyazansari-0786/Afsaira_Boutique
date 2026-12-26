"use client";

import { useId, useRef, useState } from "react";
import { focusFirstError } from "@/components/account/send";
import { Field, Problem } from "@/components/ui/field";
import { useAction } from "./use-action";

type Line = { key: number; label: string; amount: string };
type Props = {
  enquiry: string; replaces: string | null; today: string;
  start: { items: { label: string; amount: number }[]; advance: string; expectedBy: string; validUntil: string; message: string };
  advancePercent: number | null;
};

const read = (amount: string) => Number(amount.replace(/[\s,₹]/g, "")) || 0;
const words = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

/** Writes a quotation line by line, on the same kind of tag the customer sees. */
export function QuotationEditor({ enquiry, replaces, today, start, advancePercent }: Props) {
  const prefix = useId();
  const form = useRef<HTMLFormElement>(null);
  const counter = useRef(start.items.length);
  const [lines, setLines] = useState<Line[]>(() =>
    start.items.length ? start.items.map((item, key) => ({ key, label: item.label, amount: String(item.amount) })) : [{ key: 0, label: "", amount: "" }],
  );
  const [rest, setRest] = useState({ advance: start.advance, expectedBy: start.expectedBy, validUntil: start.validUntil, message: start.message });
  const { run, busy, errors, clear } = useAction("quotation.send");

  const total = lines.reduce((sum, line) => sum + read(line.amount), 0);
  const usual = advancePercent === null ? null : Math.round((total * advancePercent) / 100);

  const change = (key: number, part: Partial<Line>) => {
    setLines((now) => now.map((line) => (line.key === key ? { ...line, ...part } : line)));
    clear();
  };
  const field = (name: keyof typeof rest) => ({
    id: `${prefix}${name}`, name, value: rest[name], error: errors[name],
    onChange: (value: string) => {
      setRest((now) => ({ ...now, [name]: value }));
      clear();
    },
  });

  return (
    <form
      ref={form} noValidate className="grid gap-7"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        const items = lines.map(({ label, amount }) => ({ label, amount }));
        if (!(await run({ enquiry, replaces, items, ...rest }))) focusFirstError(form.current);
      }}
    >
      <fieldset>
        <legend className="mb-3 font-medium">Price, line by line</legend>
        <ul className="grid gap-4">
          {lines.map((line, i) => (
            <li key={line.key} className="grid grid-cols-[1fr_8rem] gap-x-3 sm:grid-cols-[1fr_9rem_5rem]">
              <Field id={`${prefix}label${line.key}`} name={`items.${i}.label`} label="For" placeholder={i === 0 ? "Stitching and lining" : ""} maxLength={120} autoComplete="off" value={line.label} error={errors[`items.${i}.label`]} onChange={(label) => change(line.key, { label })} />
              <Field id={`${prefix}amount${line.key}`} name={`items.${i}.amount`} label="Rupees" inputMode="numeric" maxLength={12} autoComplete="off" value={line.amount} error={errors[`items.${i}.amount`]} onChange={(amount) => change(line.key, { amount })} />
              {lines.length > 1 && (
                <button type="button" onClick={() => { setLines((now) => now.filter((l) => l.key !== line.key)); clear(); }} className="min-h-11 cursor-pointer justify-self-start sm:mt-10 sm:self-start">
                  <span className="stitch-link" data-on="">Remove<span className="sr-only"> line {i + 1}</span></span>
                </button>
              )}
            </li>
          ))}
        </ul>
        <div className="border-accent mt-5 flex flex-wrap items-baseline justify-between gap-x-6 border-t-2 pt-3">
          {lines.length < 20 && (
            <button type="button" onClick={() => setLines((now) => [...now, { key: ++counter.current, label: "", amount: "" }])} className="min-h-11 cursor-pointer font-medium">
              <span className="stitch-link" data-on="">Add a line</span>
            </button>
          )}
          <p className="ml-auto">Total <output className="ml-3 font-serif text-3xl">{words(total)}</output></p>
        </div>
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Field {...field("advance")} label="Advance before work begins" hint="In rupees. 0 if none is needed." inputMode="numeric" maxLength={12} autoComplete="off" />
          {usual !== null && usual > 0 && read(rest.advance) !== usual && (
            <button type="button" onClick={() => { setRest((now) => ({ ...now, advance: String(usual) })); clear(); }} className="min-h-11 cursor-pointer"><span className="stitch-link" data-on="">Use the usual {advancePercent}%: {words(usual)}</span></button>
          )}
        </div>
        <Field {...field("expectedBy")} label="Ready by about" hint="The customer sees this date." type="date" min={today} />
        <Field {...field("validUntil")} label="Price held until" type="date" min={today} />
        <Field {...field("message")} label="Message to the customer" optional rows={4} maxLength={1000} className="col-span-full" />
      </div>
      <div>
        <button type="submit" disabled={busy} className="btn cursor-pointer disabled:cursor-wait disabled:opacity-60">{busy ? "Sending…" : replaces ? "Send this new quotation" : "Send this quotation"}</button>
        <div role="alert"><Problem name={`${prefix}form`} message={errors.form ?? errors.items} /></div>
      </div>
    </form>
  );
}
