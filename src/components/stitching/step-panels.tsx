"use client";

import Link from "next/link";
import { Notice } from "@/components/ui/notice";
import { PhotoStack } from "@/components/three-d/photo-stack";
import { garmentPhotos } from "@/content/garment-photos";
import { fabricPhotos, methodPhotos, occasionPhotos } from "@/content/stitching-form";
import {
  dayTimes, fabrics, fits, garmentChoices, garmentLabel, garmentMeasures, measures, methods, occasions, regions, units, wearers,
  type GarmentChoice, type MeasureId,
} from "@/lib/enquiry/options";
import { checkStep, steps, todayInIndia, type Draft } from "@/lib/enquiry/schema";
import { boardPhotos } from "./outfit-board";
import { Field, Problem } from "@/components/ui/field";
import { Choices, TextField, Tick, type Form } from "./fields";
import { PicturePicker, type Picture } from "./picture-picker";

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
        form={form} name="garment" legend="What would you like made?" columns="grid-cols-2 sm:grid-cols-4"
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
    </div>
  );
}

function Method({ form }: { form: Form }) {
  return (
    <div className="grid gap-9">
      <Choices form={form} name="method" legend="How would you like to be measured?" columns="grid-cols-2 max-w-2xl" options={list(methods, methodPhotos)} />
      {form.draft.method === "appointment" && (
        <>
          <TextField form={form} name="appointmentDate" label="Day that suits you" hint="A suggestion. It is not booked until we confirm it." type="date" min={todayInIndia()} className="max-w-xs" />
          <Choices form={form} name="appointmentTime" legend="Time of day" columns="grid-cols-3 max-w-xl" options={list(dayTimes)} />
        </>
      )}
    </div>
  );
}

function Measurements({ form }: { form: Form }) {
  const { draft, set, errors } = form;
  const garment = (draft.garment || "other") as GarmentChoice;
  const { need, extra } = garmentMeasures[garment];
  const field = (id: MeasureId, optional: boolean) => (
    <Field
      key={id} name={`measurements.${id}`} label={measures[id].label} hint={measures[id].hint} optional={optional}
      value={draft.measurements[id] ?? ""} error={errors[`measurements.${id}`]} inputMode="decimal" maxLength={6} autoComplete="off"
      suffix={draft.unit === "cm" ? "cm" : "in"}
      onChange={(value) => set({ measurements: { ...draft.measurements, [id]: value } })}
      className="flex flex-col justify-end"
    />
  );
  return (
    <div className="grid gap-9">
      <p className="note">
        {garment === "other" ? "Give us what you can." : `For a ${garmentLabel(garment).toLowerCase()}, we need these.`} Use a soft tape over light clothes, and measure the body, not the clothes.
      </p>
      <Choices form={form} name="unit" legend="Measured in" columns="grid-cols-2 max-w-md" options={list(units)} />
      {need.length > 0 && <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-6">{need.map((id) => field(id, false))}</div>}
      <div>
        {need.length > 0 && <h3 className="display-3 mb-5">If you can, add these</h3>}
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-6">{extra.map((id) => field(id, true))}</div>
      </div>
      <TextField form={form} name="measureNote" label="Anything we should know" hint="Such as one shoulder higher, or room for a growing girl." optional rows={3} maxLength={500} />
    </div>
  );
}

function Design({ form, pictures, onPictures }: { form: Form; pictures: Picture[]; onPictures: (update: (now: Picture[]) => Picture[]) => void }) {
  return (
    <div className="grid gap-9">
      <Choices form={form} name="fit" legend="How should it fit?" columns="grid-cols-1 sm:grid-cols-3" options={list(fits)} />
      <PicturePicker pictures={pictures} onChange={onPictures} />
      <TextField form={form} name="notes" label="Describe what you have in mind" hint="Neckline, sleeves, embroidery, lining, colours." optional rows={5} maxLength={1000} />
    </div>
  );
}

function Delivery({ form }: { form: Form }) {
  return (
    <div className="grid gap-9">
      <Choices form={form} name="region" legend="Where should it go?" columns="sm:grid-cols-2" options={list(regions)} />
      <div className="grid gap-7 sm:grid-cols-2">
        <TextField form={form} name="city" label="City or town" autoComplete="address-level2" maxLength={60} />
        <TextField form={form} name="pincode" label="PIN code" optional inputMode="numeric" autoComplete="postal-code" maxLength={7} />
        <TextField form={form} name="date" label="Needed by" hint="We tell you if we can meet it." optional type="date" min={todayInIndia()} className="flex flex-col justify-end" />
        <TextField form={form} name="budget" label="Budget in rupees" hint="It helps us suggest fabric and handwork. The price comes in your quotation." optional inputMode="numeric" maxLength={12} className="flex flex-col justify-end" />
      </div>
    </div>
  );
}

const day = (value: string) =>
  value && new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

/** The answers in words, one group per step. */
function summary(d: Draft, pictures: Picture[]): [string, string][][] {
  const set = garmentMeasures[(d.garment || "other") as GarmentChoice];
  const taken = [...set.need, ...set.extra].filter((id) => d.measurements[id]?.trim());
  return [
    [["Name", d.name], ["Mobile", d.phone], ["Email", d.email]],
    [["Garment", d.garment === "other" ? d.garmentOther : d.garment && garmentLabel(d.garment)], ["For", labelOf(wearers, d.wearer)]],
    [["Fabric", labelOf(fabrics, d.fabric)], ["About it", d.fabricNote]],
    [["Occasion", d.occasion === "other" ? d.occasionOther : labelOf(occasions, d.occasion)]],
    [["Measuring", labelOf(methods, d.method)], ...(d.method === "appointment" ? [["Suggested day", `${day(d.appointmentDate)}, ${labelOf(dayTimes, d.appointmentTime).toLowerCase()}`] as [string, string]] : [])],
    d.method === "online"
      ? [...taken.map((id) => [measures[id].label, `${d.measurements[id]} ${d.unit}`] as [string, string]), ["Note", d.measureNote]]
      : [],
    [["Fit", labelOf(fits, d.fit)], ["Pictures", pictures.length ? String(pictures.length) : "None"], ["Notes", d.notes]],
    [["Deliver to", [labelOf(regions, d.region), d.city, d.pincode].filter(Boolean).join(", ")], ["Needed by", day(d.date)], ["Budget", d.budget && `₹${d.budget.replace(/^₹\s*/, "")}`]],
  ];
}

function Review({ form, pictures, updates, onEdit }: { form: Form; pictures: Picture[]; updates: boolean; onEdit: (step: number) => void }) {
  const { draft } = form;
  return (
    <div className="grid gap-10">
      <PhotoStack photos={boardPhotos(draft)} sizes="60vw" className="mx-auto w-full max-w-xs lg:hidden" />
      <div>
        {summary(draft, pictures).map((rows, i) => {
          const step = steps[i];
          if (!step || !rows.length) return null;
          const wrong = Object.keys(checkStep(i, draft)).length > 0;
          return (
            <section key={step.id} className="border-line grid gap-x-6 gap-y-2 border-t border-dashed py-5 sm:grid-cols-[11rem_1fr_auto]">
              <h3 className="font-serif text-xl">{step.title}</h3>
              <dl className={`grid gap-x-6 gap-y-1 ${step.id === "measurements" ? "sm:grid-cols-2" : ""}`}>
                {rows.filter(([, value]) => value).map(([label, value]) => (
                  <div key={label} className="flex flex-wrap gap-x-2">
                    <dt className="text-muted">{label}</dt>
                    <dd className="min-w-0 break-words whitespace-pre-line">{value}</dd>
                  </div>
                ))}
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
          I agree to AFSAIRA using these details and pictures to answer my enquiry and prepare a quotation, as the{" "}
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
  /** Whether WhatsApp updates can be offered. */
  updates: boolean;
  onPictures: (update: (now: Picture[]) => Picture[]) => void; onEdit: (step: number) => void;
};

export function StepPanel({ step, form, pictures, updates, onPictures, onEdit }: PanelProps) {
  switch (steps[step]?.id) {
    case "you": return <You form={form} />;
    case "garment": return <Garment form={form} />;
    case "fabric": return <Fabric form={form} />;
    case "occasion": return <Occasion form={form} />;
    case "method": return <Method form={form} />;
    case "measurements": return <Measurements form={form} />;
    case "design": return <Design form={form} pictures={pictures} onPictures={onPictures} />;
    case "delivery": return <Delivery form={form} />;
    default: return <Review form={form} pictures={pictures} updates={updates} onEdit={onEdit} />;
  }
}
