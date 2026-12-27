"use client";

import Image from "next/image";
import Link from "next/link";
import { Notice } from "@/components/ui/notice";
import { PhotoStack } from "@/components/three-d/photo-stack";
import { garmentPhotos } from "@/content/garment-photos";
import { fabricPhotos, methodPhotos, occasionPhotos } from "@/content/stitching-form";
import { measurementsOf, measures, type MeasureId, type MeasureValues } from "@/lib/enquiry/measurements";
import {
  dayTimes, fabrics, fits, garmentChoices, garmentLabel, methods, occasions, regions, units, visitContacts, wearers, type GarmentChoice, type Unit,
} from "@/lib/enquiry/options";
import { checkStep, steps, todayInIndia, type Draft } from "@/lib/enquiry/schema";
import { Checkbox, Field, Problem } from "@/components/ui/field";
import { TextButton } from "@/components/ui/text-link";
import type { Picture } from "./draft-store";
import { Choices, TextField, Tick, type Form } from "./fields";
import { boardPhotos } from "./outfit-board";
import { PicturePicker } from "./picture-picker";

type Options = Record<string, string | { label: string; text?: string }>;
const list = (options: Options, photos?: Record<string, React.ComponentProps<typeof PhotoStack>["photos"][number]>) =>
  Object.entries(options).map(([id, value]) => ({
    id, photo: photos?.[id], ...(typeof value === "string" ? { label: value } : { label: value.label, text: value.text }),
  }));
const labelOf = (options: Options, id: string) => {
  const value = options[id];
  return typeof value === "string" ? value : value?.label ?? "";
};

function You({ form }: { form: Form }) {
  return (
    <div className="grid gap-7 sm:grid-cols-2">
      <TextField form={form} name="name" label="Your name" autoComplete="name" maxLength={80} className="sm:col-span-2" />
      <TextField form={form} name="phone" label="Mobile number" hint="We send the quotation here." type="tel" inputMode="tel" autoComplete="tel" maxLength={20} />
      <TextField form={form} name="email" label="Email" hint="Another way for us to reach you." optional type="email" inputMode="email" autoComplete="email" maxLength={120} />
    </div>
  );
}

function Garment({ form }: { form: Form }) {
  return (
    <div className="grid gap-9">
      <Choices
        form={form} name="garment" legend="What would you like made?" columns="grid-cols-2 sm:grid-cols-3"
        options={garmentChoices.map((id) => ({ id, label: garmentLabel(id), photo: garmentPhotos[id] }))}
      />
      {form.draft.garment === "other" && (
        <TextField form={form} name="garmentOther" label="What is it?" hint="For example a jacket, a skirt or a dupatta." maxLength={80} />
      )}
      <Choices form={form} name="wearer" legend="Who will wear it?" columns="grid-cols-2 max-w-xl" options={list(wearers)} />
      {form.draft.wearer === "girl" && (
        <Notice>A parent or guardian must send this enquiry and give her measurements. Please do not send photographs of her.</Notice>
      )}
    </div>
  );
}

function Fabric({ form }: { form: Form }) {
  return (
    <div className="grid gap-9">
      <Choices form={form} name="fabric" legend="Where will the fabric come from?" columns="sm:grid-cols-3" options={list(fabrics, fabricPhotos)} />
      <TextField
        form={form} name="fabricNote" label="About the fabric" optional rows={3} maxLength={300}
        hint={form.draft.fabric === "own" ? "The kind of fabric, its colour, and how many metres you have." : "Colours, fabrics or a feel you like."}
      />
    </div>
  );
}

function Occasion({ form }: { form: Form }) {
  return (
    <div className="grid gap-9">
      <Choices form={form} name="occasion" legend="What is it for?" columns="grid-cols-2 sm:grid-cols-4" options={list(occasions, occasionPhotos)} />
      {form.draft.occasion === "other" && <TextField form={form} name="occasionOther" label="Which occasion?" maxLength={80} />}
      <Choices form={form} name="fit" legend="How should it fit?" columns="grid-cols-1 sm:grid-cols-3" options={list(fits)} />
      <TextField
        form={form} name="design" label="The design you have in mind" optional rows={4} maxLength={1000}
        hint="Neckline, sleeves, embroidery, lining, colours. You can add pictures in a later step."
      />
    </div>
  );
}

/** Measurements from an earlier enquiry of someone who is signed in. */
export type SavedForForm = { id: string; garment: string; wearer: string; unit: Unit; values: MeasureValues; byUs: boolean; day: string };

function Measurements({ form, saved }: { form: Form; saved: SavedForForm[] }) {
  const { draft, set, errors } = form;
  const garment = (draft.garment || "other") as GarmentChoice;
  const { parts, extra } = measurementsOf(garment);
  // "Something else" can be anything, so earlier figures may not fit it
  const earlier = garment === "other" ? undefined : saved.find((s) => s.garment === garment && s.wearer === (draft.wearer || "woman"));
  const filled = earlier && earlier.unit === draft.unit && Object.entries(earlier.values).every(([id, value]) => draft.measurements[id] === String(value));
  const field = (id: MeasureId, optional: boolean) => (
    <Field
      key={id} name={`measurements.${id}`} label={measures[id].label} hint={measures[id].hint} optional={optional}
      value={draft.measurements[id] ?? ""} error={errors[`measurements.${id}`]} inputMode="decimal" maxLength={6} autoComplete="off"
      suffix={draft.unit === "cm" ? "cm" : "in"}
      onChange={(value) => set({ measurements: { ...draft.measurements, [id]: value } })}
      className="flex flex-col justify-end"
    />
  );
  const grid = "grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-6";
  return (
    <div className="grid gap-9">
      {earlier && (
        <Notice>
          <p>We have {earlier.byUs ? "the measurements we took" : "the measurements you sent"} for a {garmentLabel(garment).toLowerCase()} on {earlier.day}.{draft.wearer === "girl" && " Check that they still fit her."}</p>
          {filled
            ? <p role="status" className="flex min-h-11 items-center font-medium">They are filled in below.</p>
            : (
              <TextButton onClick={() => set({ unmeasured: false, method: draft.unmeasured ? "" : draft.method, unit: earlier.unit, measurements: Object.fromEntries(Object.entries(earlier.values).map(([id, value]) => [id, String(value)])) })}>
                Use them again
              </TextButton>
            )}
        </Notice>
      )}
      <Checkbox name="unmeasured" checked={draft.unmeasured} onChange={(on) => set({ unmeasured: on, method: on ? "appointment" : "" })}>
        I do not have measurements. Please measure me in person.
      </Checkbox>
      {draft.unmeasured ? (
        <p className="note">That is fine. In the next step you choose a day, and tell us where you are.</p>
      ) : (
        <>
          <p className="note">
            {garment === "other" ? "Give us what you can." : `For a ${garmentLabel(garment).toLowerCase()}, we need these.`} Use a soft tape over light clothes, and measure the body, not the clothes.
          </p>
          <Choices form={form} name="unit" legend="Measured in" columns="grid-cols-2 max-w-md" options={list(units)} />
          {parts.map(({ title, fields }) => (
            <div key={fields[0]}>
              {title && <h3 className="display-3 mb-5">{title}</h3>}
              <div className={grid}>{fields.map((id) => field(id, false))}</div>
            </div>
          ))}
          <div>
            {parts.length > 0 && <h3 className="display-3 mb-5">If you can, add these</h3>}
            <div className={grid}>{extra.map((id) => field(id, true))}</div>
          </div>
          <TextField form={form} name="measureNote" label="Anything we should know" hint="Such as one shoulder higher, or room for a growing girl." optional rows={3} maxLength={500} />
        </>
      )}
    </div>
  );
}

function Method({ form }: { form: Form }) {
  const { draft } = form;
  return (
    <div className="grid gap-9">
      <Choices form={form} name="method" legend="Which do you prefer?" columns="grid-cols-2 max-w-2xl" options={list(methods, methodPhotos)} />
      {draft.method === "appointment" && (
        <>
          <Notice>This is a request, not a booking. Your appointment is fixed only when AFSAIRA confirms the day, time and place with you.</Notice>
          <TextField form={form} name="appointmentDate" label="Day that suits you" type="date" min={todayInIndia()} className="max-w-xs" />
          <Choices form={form} name="appointmentTime" legend="Time that suits you" columns="sm:grid-cols-3" options={list(dayTimes)} />
          <div className="grid gap-7 sm:grid-cols-2">
            <TextField form={form} name="visitAddress" label="Where are you?" hint="Your address, or at least your area." autoComplete="street-address" maxLength={160} className="sm:col-span-2" />
            <TextField form={form} name="visitCity" label="City or town" autoComplete="address-level2" maxLength={60} />
            <TextField form={form} name="visitPincode" label="PIN code" optional inputMode="numeric" autoComplete="postal-code" maxLength={7} />
          </div>
          <Choices
            form={form} name="visitContact" legend="Whom should we call about it?" columns="sm:grid-cols-2 max-w-2xl"
            options={[{ id: "me", label: visitContacts.me, text: [draft.name.trim(), draft.phone.trim()].filter(Boolean).join(", ") }, { id: "other", label: visitContacts.other, text: "Give us their name and number." }]}
          />
          {draft.visitContact === "other" && (
            <div className="grid gap-7 sm:grid-cols-2">
              <TextField form={form} name="visitName" label="Their name" maxLength={80} />
              <TextField form={form} name="visitPhone" label="Their mobile number" type="tel" inputMode="tel" maxLength={20} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Delivery({ form }: { form: Form }) {
  const { draft, set } = form;
  const visit = draft.method === "appointment" && draft.visitAddress.trim() && !draft.line1;
  return (
    <div className="grid gap-9">
      <Choices form={form} name="region" legend="Where should it go?" columns="sm:grid-cols-2" options={list(regions)} />
      {visit && (
        <div>
          <TextButton onClick={() => set({ line1: draft.visitAddress.slice(0, 120), city: draft.visitCity, pincode: draft.visitPincode })}>Use the address from my appointment</TextButton>
        </div>
      )}
      <div className="grid gap-7 sm:grid-cols-2">
        <TextField form={form} name="line1" label="House number and street" autoComplete="shipping address-line1" maxLength={120} className="sm:col-span-2" />
        <TextField form={form} name="line2" label="Area or landmark" optional autoComplete="shipping address-line2" maxLength={120} className="sm:col-span-2" />
        <TextField form={form} name="city" label="City or town" autoComplete="shipping address-level2" maxLength={60} />
        <TextField form={form} name="state" label="State" autoComplete="shipping address-level1" maxLength={60} />
        <TextField form={form} name="pincode" label="PIN code" inputMode="numeric" autoComplete="shipping postal-code" maxLength={7} />
      </div>
      <TextField form={form} name="date" label="Day you would like it by" hint="We tell you in your quotation if we can meet it." optional type="date" min={todayInIndia()} className="max-w-xs" />
    </div>
  );
}

function Budget({ form }: { form: Form }) {
  return (
    <div className="grid gap-9">
      <TextField form={form} name="budget" label="Budget in rupees" hint="It helps us suggest fabric and handwork. The price comes in your quotation." optional inputMode="numeric" maxLength={12} className="max-w-xs" />
      <TextField form={form} name="instructions" label="Anything else" hint="Such as a trial before the event, a matching dupatta, or the best time to call you." optional rows={5} maxLength={1000} />
    </div>
  );
}

const day = (value: string) =>
  value && new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

type Rows = [string, string | false | undefined][];

/** The answers in words, one group per step. */
function summary(d: Draft): Rows[] {
  const taken = measurementsOf(d.garment).all.filter((id) => d.measurements[id]?.trim());
  const visit = d.method === "appointment";
  return [
    [["Name", d.name], ["Mobile", d.phone], ["Email", d.email]],
    [["Garment", d.garment === "other" ? d.garmentOther : d.garment && garmentLabel(d.garment)], ["For", labelOf(wearers, d.wearer)]],
    [["Fabric", labelOf(fabrics, d.fabric)], ["About it", d.fabricNote]],
    [["Occasion", d.occasion === "other" ? d.occasionOther : labelOf(occasions, d.occasion)], ["Fit", labelOf(fits, d.fit)], ["Design", d.design]],
    d.unmeasured ? [["", "To be taken in person"]] : [...taken.map((id): Rows[number] => [measures[id].label, `${d.measurements[id]} ${d.unit}`]), ["Note", d.measureNote]],
    [
      ["", labelOf(methods, d.method)],
      ["Day asked for", visit && [day(d.appointmentDate), labelOf(dayTimes, d.appointmentTime).toLowerCase()].filter(Boolean).join(", ")],
      ["Where", visit && [d.visitAddress, d.visitCity, d.visitPincode].filter(Boolean).join(", ")],
      ["Call", visit && (d.visitContact === "other" ? [d.visitName, d.visitPhone] : [d.name, d.phone]).filter(Boolean).join(", ")],
      ["", visit && "Not booked until AFSAIRA confirms it."],
    ],
    [["", !d.pictures.length && "None"]],
    [["Address", [d.line1, d.line2, d.city, d.state, d.pincode].filter(Boolean).join(", ")], ["Area", labelOf(regions, d.region)], ["Wanted by", day(d.date) || "No fixed day"]],
    [["Budget", d.budget ? `₹${d.budget.replace(/^₹\s*/, "")}` : "Not given"], ["Anything else", d.instructions]],
  ];
}

function Review({ form, pictures, updates, onEdit }: { form: Form; pictures: Picture[]; updates: boolean; onEdit: (step: number) => void }) {
  const { draft } = form;
  return (
    <div className="grid gap-10">
      <PhotoStack photos={boardPhotos(draft)} sizes="60vw" className="mx-auto w-full max-w-xs lg:hidden" />
      <div>
        {summary(draft).map((rows, i) => {
          const step = steps[i];
          if (!step) return null;
          const wrong = Object.keys(checkStep(i, draft)).length > 0;
          return (
            <section key={step.id} className="border-line grid gap-x-6 gap-y-2 border-t border-dashed py-5 sm:grid-cols-[11rem_1fr_auto]">
              <h3 className="font-serif text-xl">{step.title}</h3>
              <dl className={`grid content-start gap-x-6 gap-y-1 ${step.id === "measurements" ? "sm:grid-cols-2" : ""}`}>
                {rows.filter(([, value]) => value).map(([label, value]) => (
                  <div key={`${label}${value}`} className={`flex flex-wrap gap-x-2 ${value && value.length > 40 ? "sm:col-span-full" : ""}`}>
                    <dt className={label ? "text-muted" : "sr-only"}>{label || step.title}</dt>
                    <dd className="min-w-0 break-words whitespace-pre-line">{value}</dd>
                  </div>
                ))}
                {step.id === "pictures" && pictures.length > 0 && (
                  <div>
                    <dt className="sr-only">Pictures</dt>
                    <dd><ul className="flex flex-wrap gap-3">{pictures.map((p, n) => (
                      <li key={p.id} data-tilt="card" className="stack-photo aspect-3/4 w-20 sm:w-24">
                        <Image src={p.thumb} alt={`Picture ${n + 1}: ${p.name}`} fill unoptimized className={`object-cover ${p.state === "stored" ? "" : "opacity-50"}`} />
                      </li>
                    ))}</ul></dd>
                    {pictures.some((p) => p.state !== "stored") && (
                      <dd className="mt-2">{pictures.some((p) => p.state === "failed") ? "A picture was not uploaded. Use Change to try again or remove it." : "Still uploading…"}</dd>
                    )}
                  </div>
                )}
                {wrong && <p className="text-problem font-medium">Something is missing here.</p>}
              </dl>
              <button type="button" onClick={() => onEdit(i)} className="min-h-11 cursor-pointer justify-self-start sm:-mt-2">
                <span className="stitch-link" data-on="">Change<span className="sr-only"> {step.title.toLowerCase()}</span></span>
              </button>
            </section>
          );
        })}
      </div>
      <div className="border-gold grid gap-6 border border-dashed p-5 sm:p-8">
        {draft.wearer === "girl" && (
          <Tick form={form} name="guardian">I am her parent or guardian, and I agree to AFSAIRA using her measurements for this outfit.</Tick>
        )}
        <Tick form={form} name="consent">
          I agree to AFSAIRA using these details, measurements and pictures to answer my enquiry and prepare a quotation, as the{" "}
          <Link href="/privacy" target="_blank" className="underline underline-offset-4">Privacy Policy<span className="sr-only"> (opens in a new tab)</span></Link> explains.
        </Tick>
        <Tick form={form} name="understood">
          I understand that this is an enquiry, not an order. There is nothing to pay now, and work starts only after I approve a quotation.
        </Tick>
        {updates && (
          <Tick form={form} name="updates">
            Optional: send me updates about this enquiry and order from AFSAIRA on WhatsApp. I can stop them at any time by replying STOP.
          </Tick>
        )}
      </div>
      <Problem name="form" message={form.errors.form} />
    </div>
  );
}

type PanelProps = {
  step: number; form: Form; pictures: Picture[];
  /** Whether booking is switched on. */
  open: boolean;
  saved: SavedForForm[];
  /** Whether WhatsApp updates can be offered. */
  updates: boolean;
  onEdit: (step: number) => void;
};

export function StepPanel({ step, form, pictures, open, saved, updates, onEdit }: PanelProps) {
  switch (steps[step]?.id) {
    case "you": return <You form={form} />;
    case "garment": return <Garment form={form} />;
    case "fabric": return <Fabric form={form} />;
    case "occasion": return <Occasion form={form} />;
    case "method": return <Method form={form} />;
    case "measurements": return <Measurements form={form} saved={saved} />;
    case "pictures": return <PicturePicker form={form} pictures={pictures} open={open} />;
    case "delivery": return <Delivery form={form} />;
    case "budget": return <Budget form={form} />;
    default: return <Review form={form} pictures={pictures} updates={updates} onEdit={onEdit} />;
  }
}
