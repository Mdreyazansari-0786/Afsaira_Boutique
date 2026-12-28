"use client";

import Image from "next/image";
import Link from "next/link";
import { Choices, TextField, Tick, type Form } from "@/components/stitching/fields";
import { PicturePicker } from "@/components/stitching/picture-picker";
import type { Picture } from "@/components/stitching/draft-store";
import { ChoiceCard, errorId, Problem } from "@/components/ui/field";
import { TextButton } from "@/components/ui/text-link";
import { visitPhotos } from "@/content/booking";
import { garmentPhotos } from "@/content/garment-photos";
import { visitTypes, isVisitType, type VisitType } from "@/lib/booking/slots";
import { garmentChoices, garmentLabel, wearers } from "@/lib/enquiry/options";
import type { WebsitePicture } from "@/lib/server/showcase";
import { SlotPicker } from "./slot-picker";

export type Store = { address: string | null; hours: string | null; map: string | null };
export type Idea = { id: string; caption: string; picture: WebsitePicture };
type Props = { form: Form; pictures: Picture[]; open: boolean; updates: boolean; store: Store; areas: string; offered: VisitType[]; idea: Idea | null; turn: number };

const garmentOptions = garmentChoices.map((id) => ({ id, label: garmentLabel(id), photo: garmentPhotos[id] }));

function Visit({ form, open, store, areas, offered, turn }: Props) {
  const { draft, set, errors } = form;
  const type = isVisitType(draft.visit) ? draft.visit : null;
  return (
    <div className="grid gap-12">
      <fieldset aria-describedby={errors.visit ? errorId("visit") : undefined}>
        <legend className="sr-only">Where should we meet?</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          {offered.map((id) => (
            <ChoiceCard
              key={id} name="visit" value={id} {...visitTypes[id]} checked={draft.visit === id} invalid={Boolean(errors.visit)}
              onChange={() => set({ visit: id, date: "", time: "" })}
              picture={<Image src={visitPhotos[id].image} alt="" fill sizes="(min-width: 64rem) 24vw, 90vw" className="choice-image object-cover" style={{ objectPosition: visitPhotos[id].position }} />}
            />
          ))}
        </div>
        <Problem name="visit" message={errors.visit} />
      </fieldset>

      {type === "store" && (
        <div className="note">
          <p className="font-medium">AFSAIRA store</p>
          <p>{store.address ?? "The address is still to be added here. We send it to you with the confirmation."}</p>
          {store.hours && <p className="text-muted">{store.hours}</p>}
          {store.map && <p className="mt-1"><a href={store.map} target="_blank" rel="noreferrer" className="stitch-link font-medium" data-on="">See it on the map<span className="sr-only"> (opens in a new tab)</span></a></p>}
        </div>
      )}
      {type === "home" && (
        <div>
          <h3 className="display-3">Where should we come?</h3>
          <p className="text-muted mt-1">We make home visits in {areas}.</p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <TextField form={form} name="line1" label="House number and street" autoComplete="address-line1" maxLength={120} className="sm:col-span-2" />
            <TextField form={form} name="line2" label="Area or landmark" optional autoComplete="address-line2" maxLength={120} className="sm:col-span-2" />
            <TextField form={form} name="city" label="City" autoComplete="address-level2" maxLength={60} />
            <TextField form={form} name="pincode" label="PIN code" inputMode="numeric" autoComplete="postal-code" maxLength={7} />
          </div>
        </div>
      )}
      {type && <SlotPicker key={type} type={type} date={draft.date} time={draft.time} errors={errors} onChange={set} turn={turn} open={open} />}
    </div>
  );
}

function Design({ form, pictures, open, idea }: Props) {
  const { draft, set, errors } = form;
  return (
    <div className="grid gap-12">
      {idea && draft.idea === idea.id && (
        <div className="note flex items-center gap-5">
          <Image src={idea.picture.src} width={idea.picture.width} height={idea.picture.height} alt="" sizes="96px" className="aspect-3/4 w-20 shrink-0 object-cover" />
          <div>
            <p className="font-medium">You chose “{idea.caption}”</p>
            <p className="text-muted caption">We bring this design up at the appointment.</p>
            <TextButton onClick={() => { set({ idea: "" }); window.history.replaceState(null, "", window.location.pathname); }}>Leave it out</TextButton>
          </div>
        </div>
      )}
      <Choices form={form} name="garment" legend="What would you like made?" options={garmentOptions} columns="grid-cols-2 sm:grid-cols-3 xl:grid-cols-4" />
      {draft.garment === "other" && <TextField form={form} name="garmentOther" label="What would you like made?" maxLength={80} />}
      <Choices form={form} name="wearer" legend="Who will wear it?" options={Object.entries(wearers).map(([id, label]) => ({ id, label }))} columns="grid-cols-2 max-w-md" />
      <TextField form={form} name="design" label="Your design" optional rows={4} maxLength={1000} hint="Colour, fabric, neckline, sleeves, work, the occasion. Whatever you already know." />
      <PicturePicker form={{ ...form, errors }} pictures={pictures} open={open} />
    </div>
  );
}

function You({ form, updates }: Props) {
  const { draft } = form;
  return (
    <div className="grid gap-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField form={form} name="name" label="Name" autoComplete="name" maxLength={80} />
        <TextField form={form} name="phone" label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} />
        <TextField form={form} name="email" label="Email" type="email" inputMode="email" autoComplete="email" maxLength={120} hint="We send the confirmation here." className="sm:col-span-2" />
        <TextField form={form} name="notes" label="Anything else we should know" optional rows={3} maxLength={1000} className="sm:col-span-2" />
      </div>
      <div className="mt-2 grid gap-5">
        {draft.wearer === "girl" && <Tick form={form} name="guardian">I am the parent or guardian of the child this is for.</Tick>}
        <Tick form={form} name="consent">
          AFSAIRA may use these details to arrange the appointment and to prepare an offer, as the{" "}
          <Link href="/privacy" target="_blank" className="underline underline-offset-4">Privacy Policy<span className="sr-only"> (opens in a new tab)</span></Link> explains.
        </Tick>
        {updates && <Tick form={form} name="updates">Also send me updates about this appointment on WhatsApp.</Tick>}
      </div>
    </div>
  );
}

const panels = [Visit, Design, You];
export function BookingPart({ part, ...props }: Props & { part: number }) {
  const Panel = panels[part] ?? Visit;
  return <Panel {...props} />;
}
