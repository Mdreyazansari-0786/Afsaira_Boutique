"use client";

import Image from "next/image";
import type { StackPhoto } from "@/components/three-d/photo-stack";
import { Checkbox, ChoiceCard, errorId, Field, Problem, type FieldProps } from "@/components/ui/field";
import type { BookingDraft as Draft, Errors } from "@/shared/booking/schema";

/** What every part receives: the answers, a way to change them, and any messages. */
export type Form = { draft: Draft; set: (change: Partial<Draft>) => void; errors: Errors };
type TextKey = { [K in keyof Draft]: Draft[K] extends string ? K : never }[keyof Draft];
type FlagKey = { [K in keyof Draft]: Draft[K] extends boolean ? K : never }[keyof Draft];

export function TextField({ form, name, ...rest }: { form: Form; name: TextKey } & Omit<FieldProps, "name" | "value" | "onChange" | "error">) {
  return <Field {...rest} name={name} value={form.draft[name]} error={form.errors[name]} onChange={(value) => form.set({ [name]: value })} />;
}

type Choice = { id: string; label: string; text?: string; photo?: StackPhoto };

/** One choice from several. With photographs it becomes a set of 3D cards. */
export function Choices({ form, name, legend, hideLegend, options, columns }: {
  form: Form; name: TextKey; legend: string; hideLegend?: boolean; options: Choice[]; columns: string;
}) {
  const error = form.errors[name];
  return (
    <fieldset aria-describedby={error ? errorId(name) : undefined}>
      <legend className={hideLegend ? "sr-only" : "mb-3 font-medium"}>{legend}</legend>
      <div className={`grid gap-3 sm:gap-5 ${columns}`}>
        {options.map(({ id, label, text, photo }) => (
          <ChoiceCard
            key={id} name={name} value={id} label={label} text={text} checked={form.draft[name] === id} onChange={() => form.set({ [name]: id })}
            picture={photo && <Image src={photo.image} alt="" fill sizes="(min-width: 64rem) 15rem, 45vw" className="choice-image object-cover" style={{ objectPosition: photo.position }} />}
          />
        ))}
      </div>
      <Problem name={name} message={error} />
    </fieldset>
  );
}

export function Tick({ form, name, children }: { form: Form; name: FlagKey; children: React.ReactNode }) {
  return <Checkbox name={name} checked={form.draft[name]} error={form.errors[name]} onChange={(on) => form.set({ [name]: on })}>{children}</Checkbox>;
}
