"use client";

import { Checkbox, Field, Problem } from "@/components/ui/field";
import { clock } from "@/shared/booking/slots";
import { sectionNames, type Settings } from "@/shared/settings";
import { Group, SaveForm, Toggles, useSaveForm } from "./save-form";

const text = (value: string | number | null) => (value === null ? "" : String(value));

type Homepage = Omit<Settings["homepage"], "film" | "filmTall" | "poster">;

/** The words in the opening, the banner and the order of the sections. */
export function HomepageForm({ start }: { start: Homepage }) {
  const { form, values, set, save, busy, saved, errors } = useSaveForm("settings.homepage", start);
  const { banner, sections } = values;
  const field = (name: "eyebrow" | "headline" | "headlineEnd" | "text") => ({ name, id: `home-${name}`, value: values[name], error: errors[name], onChange: (value: string) => set({ [name]: value }) });
  const line = (name: "text" | "label" | "href") => ({ name: `banner-${name}`, value: text(banner[name]), error: errors[`banner.${name}`], onChange: (value: string) => set({ banner: { ...banner, [name]: value } }) });
  const move = (at: number, by: number) => {
    const next = [...sections];
    const [moved] = next.splice(at, 1);
    if (moved) next.splice(at + by, 0, moved);
    set({ sections: next });
  };
  return (
    <SaveForm form={form} busy={busy} saved={saved} error={errors.form} submit="Save the homepage" onSave={() => save(values)}>
      <Group legend="Words in the opening">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field {...field("eyebrow")} label="Small line above" maxLength={60} className="col-span-full" />
          <Field {...field("headline")} label="Headline, first line" maxLength={40} />
          <Field {...field("headlineEnd")} label="Headline, second line" optional maxLength={40} />
          <Field {...field("text")} label="Text" rows={3} maxLength={260} className="col-span-full" />
        </div>
      </Group>
      <Group legend="Banner" hint="One line above the homepage, for a sale, a festival or a change of hours.">
        <Checkbox id="banner-on" checked={banner.on} onChange={(on) => set({ banner: { ...banner, on } })}>Show the banner</Checkbox>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <Field {...line("text")} label="What it says" maxLength={120} className="col-span-full" />
          <Field {...line("label")} label="Words of the link" optional maxLength={40} />
          <Field {...line("href")} label="Where the link goes" hint="An address on this website, such as /shop/bridal" optional maxLength={200} />
        </div>
      </Group>
      <Group legend="Sections" hint="Everything below the opening, from top to bottom." problem={errors.sections}>
        <ol className="border-line border-t">
          {sections.map(({ id, on }, i) => (
            <li key={id} className="border-line flex flex-wrap items-center justify-between gap-x-6 border-b py-2">
              <Checkbox id={`section-${id}`} checked={on} onChange={(shown) => set({ sections: sections.map((each) => (each.id === id ? { ...each, on: shown } : each)) })}>{sectionNames[id]}</Checkbox>
              <span className="flex gap-x-5">
                {([[-1, "Up"], [1, "Down"]] as const).map(([by, label]) => (
                  <button key={by} type="button" disabled={!sections[i + by]} onClick={() => move(i, by)} className="min-h-11 cursor-pointer font-medium disabled:cursor-default disabled:opacity-40">
                    <span className="stitch-link" data-on="">{label}<span className="sr-only">, {sectionNames[id]}</span></span>
                  </button>
                ))}
              </span>
            </li>
          ))}
        </ol>
      </Group>
    </SaveForm>
  );
}

export function SlideshowForm({ start }: { start: Settings["gallery"] }) {
  const { form, values, set, save, busy, saved, errors } = useSaveForm("settings.gallery", { rotate: start.rotate, seconds: String(start.seconds) });
  return (
    <SaveForm form={form} busy={busy} saved={saved} error={errors.form} submit="Save the slideshow" onSave={() => save(values)}>
      <Checkbox id="rotate" checked={values.rotate} onChange={(rotate) => set({ rotate })}>Move on by itself. It always waits while somebody points at it, uses the keyboard on it or has asked for less motion.</Checkbox>
      <Field name="seconds" label="Seconds for each picture" value={values.seconds} error={errors.seconds} onChange={(seconds) => set({ seconds })} inputMode="numeric" maxLength={2} className="max-w-48" />
    </SaveForm>
  );
}

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((label, value) => ({ value, label }));
const week = [...days.slice(1), ...days.slice(0, 1)];
/** Every half hour from eight in the morning to eight at night. */
const halfHours = Array.from({ length: 25 }, (_, i) => `${String(8 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);

type Booking = Settings["booking"];
const places = { store: "Visits to the store", home: "Home appointments" } as const;

/** When customers can ask for an appointment. */
export function BookingForm({ start }: { start: Booking }) {
  const { form, values, set, save, busy, saved, errors, problem } = useSaveForm("settings.booking", {
    store: { ...start.store, atOnce: String(start.store.atOnce) }, home: { ...start.home, atOnce: String(start.home.atOnce) },
    notice: String(start.notice), daysAhead: String(start.daysAhead), closed: start.closed.join("\n"),
  });
  return (
    <SaveForm
      form={form} busy={busy} saved={saved} error={errors.form} submit="Save the times" className="max-w-4xl gap-12"
      onSave={() => save({ ...values, closed: values.closed.split(/[\s,]+/).filter(Boolean) })}
    >
      {(["store", "home"] as const).map((type) => {
        const place = values[type];
        const change = (part: Partial<typeof place>) => set({ [type]: { ...place, ...part } });
        const times = [...new Set([...halfHours, ...place.times])].sort();
        return (
          <section key={type} className="grid gap-6">
            <h3 className="font-serif text-2xl">{places[type]}</h3>
            <Checkbox id={`${type}-open`} checked={place.open} onChange={(open) => change({ open })}>Customers can ask for these</Checkbox>
            <Group legend="Days"><Toggles options={week} chosen={place.days} onChange={(chosen) => change({ days: chosen })} /></Group>
            <Group legend="Times to start" problem={problem(`${type}.times`)}>
              <Toggles options={times.map((time) => ({ value: time, label: clock(time) }))} chosen={place.times} onChange={(chosen) => change({ times: chosen })} />
            </Group>
            <Field id={`${type}-at-once`} name="atOnce" label="Appointments at the same time" hint="A time is no longer offered once it is full." value={place.atOnce} error={errors[`${type}.atOnce`]} onChange={(atOnce) => change({ atOnce })} inputMode="numeric" maxLength={2} className="max-w-xs" />
          </section>
        );
      })}
      <section className="grid gap-6">
        <h3 className="font-serif text-2xl">For both</h3>
        <div className="grid max-w-2xl gap-5 sm:grid-cols-2">
          <Field name="notice" label="Shortest notice, in hours" value={values.notice} error={errors.notice} onChange={(notice) => set({ notice })} inputMode="numeric" maxLength={3} />
          <Field name="daysAhead" label="How many days ahead" value={values.daysAhead} error={errors.daysAhead} onChange={(daysAhead) => set({ daysAhead })} inputMode="numeric" maxLength={2} />
          <Field name="closed" label="Days off" hint="One date on each line, such as 2027-01-26" optional value={values.closed} error={problem("closed")} onChange={(closed) => set({ closed })} rows={4} className="col-span-full" />
        </div>
      </section>
    </SaveForm>
  );
}

/** Where home appointments and deliveries are possible, by the first digits of the PIN code. */
export function AreasForm({ start }: { start: Settings["areas"]["areas"] }) {
  const { form, values, set, save, busy, saved, errors, problem } = useSaveForm("settings.areas", { areas: start.map(({ name, pins }) => ({ name, pins: pins.join(", ") })) });
  const { areas } = values;
  const change = (i: number, part: Partial<(typeof areas)[number]>) => set({ areas: areas.map((each, n) => (n === i ? { ...each, ...part } : each)) });
  return (
    <SaveForm form={form} busy={busy} saved={saved} error={errors.form ?? errors.areas} submit="Save the areas" onSave={() => save({ areas: areas.map(({ name, pins }) => ({ name, pins: pins.split(/[\s,]+/).filter(Boolean) })) })}>
      <ul className="grid gap-8">
        {areas.map(({ name, pins }, i) => (
          <li key={i} className="grid gap-4">
            <Field id={`area-${i}`} name="area" label="Area" value={name} error={errors[`areas.${i}.name`]} onChange={(value) => change(i, { name: value })} maxLength={60} />
            <Field id={`pins-${i}`} name="pins" label="PIN codes that begin with" hint="Separate them with commas. 110 covers every PIN code from 110001 to 110999." value={pins} error={problem(`areas.${i}.pins`)} onChange={(value) => change(i, { pins: value })} rows={2} />
            <button type="button" onClick={() => set({ areas: areas.filter((_, n) => n !== i) })} className="text-muted min-h-11 w-fit cursor-pointer"><span className="stitch-link" data-on="">Remove<span className="sr-only"> {name}</span></span></button>
          </li>
        ))}
      </ul>
      {areas.length < 20 && <button type="button" onClick={() => set({ areas: [...areas, { name: "", pins: "" }] })} className="min-h-11 w-fit cursor-pointer font-medium"><span className="stitch-link" data-on="">Add an area</span></button>}
    </SaveForm>
  );
}

/** Whether the shop is open, how people pay and what delivery costs. */
export function ShopForm({ start, onlinePay }: { start: Settings["shop"]; onlinePay: boolean }) {
  const { form, values, set, save, busy, saved, errors } = useSaveForm("settings.shop", { ...start, codMost: text(start.codMost), deliveryFee: text(start.deliveryFee), freeFrom: text(start.freeFrom) });
  const money = (name: "codMost" | "deliveryFee" | "freeFrom") => ({ name, value: values[name], error: errors[name], onChange: (value: string) => set({ [name]: value }), inputMode: "numeric" as const, maxLength: 8 });
  return (
    <SaveForm form={form} busy={busy} saved={saved} error={errors.form} submit="Save the shop" onSave={() => save(values)}>
      <div className="grid gap-4">
        <Checkbox id="shop-open" checked={values.open} onChange={(open) => set({ open })}>The shop takes orders</Checkbox>
        <Checkbox id="shop-cod" checked={values.cod} onChange={(cod) => set({ cod })}>Customers may pay in cash when the parcel arrives</Checkbox>
        <Checkbox id="shop-everywhere" checked={values.everywhere} onChange={(everywhere) => set({ everywhere })}>Deliver to all of India. Otherwise only to the service areas.</Checkbox>
      </div>
      {!onlinePay && <p className="text-muted">Online payment is off until the Razorpay keys are filled in. See Set-up.{values.open && !values.cod && " Until then nobody can finish an order, because cash is off too."}</p>}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field {...money("deliveryFee")} label="Delivery fee in rupees" hint="0 for free delivery." />
        <Field {...money("freeFrom")} label="Free delivery from" hint="In rupees. Leave empty for never." optional />
        <Field {...money("codMost")} label="Largest order for cash" hint="In rupees. Leave empty for no limit." optional />
      </div>
    </SaveForm>
  );
}

/** Which messages are sent. Notes to staff and to customers alike. */
export function NotificationsForm({ off, groups }: { off: string[]; groups: { title: string; events: { id: string; name: string }[] }[] }) {
  const { form, values, set, save, busy, saved, errors } = useSaveForm("settings.notifications", { off });
  return (
    <SaveForm form={form} busy={busy} saved={saved} error={errors.form} submit="Save the messages" className="max-w-4xl" onSave={() => save(values)}>
      <div className="grid gap-10 sm:grid-cols-2">
        {groups.map(({ title, events }) => (
          <Group key={title} legend={title}>
            <div className="grid gap-3">
              {events.map(({ id, name }) => (
                <Checkbox key={id} id={`event-${id}`} checked={!values.off.includes(id)} onChange={(on) => set({ off: on ? values.off.filter((each) => each !== id) : [...values.off, id] })}>{name}</Checkbox>
              ))}
            </div>
          </Group>
        ))}
      </div>
      <Problem name="off" message={errors.off} />
    </SaveForm>
  );
}
