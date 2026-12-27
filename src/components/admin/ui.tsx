import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Opening } from "@/components/account/opening";
import { garmentPhotos } from "@/content/garment-photos";
import type { GarmentChoice } from "@/lib/enquiry/options";
import { steps, workflow, type Step } from "@/lib/admin/workflow";
import type { Activity } from "@/lib/server/activity";
import { formatDay } from "@/lib/server/orders";

/** The pieces every admin page is made of. */

export function AdminPage({ title, lead, aside, children }: { title: string; lead?: React.ReactNode; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-[84rem] px-(--gutter) pt-8 pb-24 [--gutter:1.25rem] sm:[--gutter:2rem] lg:pt-12 lg:[--gutter:3rem]">
      <header className="flex flex-wrap items-start justify-between gap-x-12 gap-y-6 lg:flex-nowrap">
        <div className="min-w-0">
          <h1 className="admin-title break-words">{title}</h1>
          {lead && <div className="mt-3 max-w-[60ch]">{lead}</div>}
        </div>
        {aside && <div className="w-full shrink-0 lg:w-auto">{aside}</div>}
      </header>
      {children}
    </div>
  );
}

export function Panel({ title, id, children, className = "" }: { title: string; id?: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={`border-line border-t border-dashed pt-8 ${className}`}>
      <h2 className="admin-heading mb-5">{title}</h2>
      {children}
    </section>
  );
}

export function Facts({ rows }: { rows: readonly (readonly [string, React.ReactNode])[] }) {
  return (
    <dl className="grid grid-cols-[minmax(7rem,auto)_1fr] gap-x-6 gap-y-2">
      {rows.filter(([, value]) => value).map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted">{label}</dt>
          <dd className="min-w-0 break-words whitespace-pre-line">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Views({ label, items }: { label: string; items: { label: string; href: string; on: boolean }[] }) {
  return (
    <nav aria-label={label} className="mt-8 flex flex-wrap gap-2">
      {items.map((item) => (
        <Link
          key={item.href} href={item.href} aria-current={item.on ? "true" : undefined}
          className="border-line aria-[current]:bg-accent aria-[current]:text-on-accent aria-[current]:border-accent hoverable:hover:border-accent flex min-h-11 items-center border px-4"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function Search({ action, value, label = "Reference or mobile number", maxLength = 20 }: { action: string; value: string; label?: string; maxLength?: number }) {
  return (
    <form action={action} className="flex w-full max-w-md items-end lg:w-md gap-3">
      <div className="grow">
        <label htmlFor="q" className="font-medium">{label}</label>
        <input id="q" name="q" type="search" defaultValue={value} maxLength={maxLength} autoComplete="off" className="field mt-2" />
      </div>
      <Button type="submit" size="small">Find</Button>
    </form>
  );
}

export const Empty = ({ children }: { children: React.ReactNode }) => <p className="text-muted mt-10 max-w-[56ch]">{children}</p>;

export function More({ href }: { href: string | null }) {
  if (!href) return null;
  return <p className="mt-8"><Link href={href} className="stitch-link font-medium" data-on="">Show older<Opening className="ml-2 font-normal" /></Link></p>;
}

/** `label` names the list for screen readers where no heading stands above it. */
export function Rows({ label, children }: { label?: string; children: React.ReactNode }) {
  return (
    <>
      {label && <h2 className="sr-only">{label}</h2>}
      <ul className={`admin-rows ${label ? "mt-8" : ""}`}>{children}</ul>
    </>
  );
}

/** One record in a list: its garment in a photograph, who and what, and where it stands. */
export function Row({ garment, href, title, meta, state, urgent, extra, children }: {
  garment?: string; href: string; title: string; meta: (string | null | false | undefined)[]; state: string; urgent?: string | false; extra?: React.ReactNode; children?: React.ReactNode;
}) {
  return (
    <li className="group relative">
      {garment && <GarmentThumb garment={garment} />}
      <div className="min-w-0 grow">
        <h3 className="font-serif text-xl">
          <Link href={href} className="after:absolute after:inset-0"><span className="stitch-link">{title}</span><Opening className="text-muted ml-3 font-sans text-base empty:hidden" /></Link>
        </h3>
        <p className="text-muted caption break-words">{meta.filter(Boolean).join(", ")}</p>
        {children && <div className="relative z-1">{children}</div>}
      </div>
      <div className="shrink-0 sm:text-right">
        <p className="font-medium">{state}</p>
        {urgent && <p className="text-problem caption font-medium">{urgent}</p>}
        {extra && <div className="text-muted caption">{extra}</div>}
      </div>
    </li>
  );
}

export function GarmentThumb({ garment, className = "w-16" }: { garment: string; className?: string }) {
  const photo = garmentPhotos[garment as GarmentChoice] ?? garmentPhotos.other;
  return (
    <div data-tilt="card" className={`aspect-4/5 shrink-0 overflow-hidden ${className}`}>
      <Image src={photo.image} alt="" fill sizes="(min-width: 64rem) 12rem, 30vw" className="object-cover" style={{ objectPosition: photo.position }} />
    </div>
  );
}

/** Opens the customer's chat in WhatsApp with the words ready. Staff read them and press send. */
export function WhatsApp({ phone, message, label = "Write on WhatsApp" }: { phone: string; message: string; label?: string }) {
  return (
    <a href={`https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" className="group inline-flex min-h-11 items-center font-medium">
      <span className="stitch-link" data-on="">{label}<span className="sr-only"> (opens in a new tab)</span></span>
    </a>
  );
}

export const Call = ({ phone }: { phone: string }) => <a href={`tel:${phone}`} className="stitch-link" data-on="">{phone.replace(/^\+91(\d{5})/, "+91 $1 ")}</a>;

const moment = (value: string) => new Date(value).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

/** Where a record stands on the way from the first message to the door. */
export function WorkflowLine({ step }: { step: Step | null }) {
  if (!step) return null;
  const at = steps.indexOf(step);
  return (
    <section className="mt-9">
      <h2 className="sr-only">Workflow</h2>
      <p className="font-medium">Step {at + 1} of {steps.length}: {workflow[step]}</p>
      <ol className="mt-3 flex max-w-2xl gap-1.5">
        {steps.map((id, i) => (
          <li key={id} aria-current={i === at ? "step" : undefined} title={workflow[id]} className={`relative flex-1 border-t-3 pb-2 ${i <= at ? "border-accent" : "border-line"}`}>
            <span className="sr-only">{workflow[id]}{i < at && " (done)"}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Who did what, newest first. `began` is when the customer's enquiry arrived. */
export function History({ entries, began, links }: { entries: Activity[]; began?: string | null; links?: boolean }) {
  const lines = [...entries, ...(began ? [{ id: "began", at: began, name: "Customer", text: "Sent the enquiry", about: null }] : [])];
  return (
    <ol className="history">
      {lines.map((a) => (
        <li key={a.id}>
          <p className="break-words">{links && a.about ? <Link href={`/admin/enquiries/${a.about}`} className="stitch-link">{a.text}</Link> : a.text}</p>
          <p className="text-muted caption">{a.name}, {moment(a.at)}</p>
        </li>
      ))}
    </ol>
  );
}

/** The first lines of a long history, with the rest folded away. */
export function RecordHistory({ entries, began }: { entries: Activity[]; began: string | null }) {
  const SHOWN = 8;
  if (entries.length <= SHOWN) return <History entries={entries} began={began} />;
  return (
    <>
      <History entries={entries.slice(0, SHOWN)} />
      <div className="mt-5"><Fold label={`Earlier (${entries.length - SHOWN + 1})`}><History entries={entries.slice(SHOWN)} began={began} /></Fold></div>
    </>
  );
}

/** A form that stays folded away until it is needed. */
export function Fold({ label, open, children }: { label: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="admin-fold">
      <summary><span className="stitch-link" data-on="">{label}</span></summary>
      <div className="pt-4 pb-2">{children}</div>
    </details>
  );
}

export function Measured({ measured: m }: { measured: { words: readonly (readonly [string, string])[]; note: string | null; by: string; at: string | null } }) {
  return (
    <>
      <Facts rows={m.words} />
      {m.note && <p className="mt-3 break-words whitespace-pre-line">{m.note}</p>}
      <p className="text-muted mt-3 caption">Taken or checked by {m.by}{m.at && `, ${formatDay(m.at)}`}</p>
    </>
  );
}

export function ReferencePictures({ enquiry, count }: { enquiry: string; count: number }) {
  if (count === 0) return null;
  return (
    <ul className="mt-6 grid grid-cols-3 gap-4 sm:grid-cols-5">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} data-tilt="card" className="aspect-3/4">
          <a href={`/api/admin/pictures/${enquiry}/${i}`} target="_blank" rel="noreferrer">
            {/* Private: opened through our server, so next/image must not keep a copy */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/admin/pictures/${enquiry}/${i}`} alt={`Reference picture ${i + 1}, open in a new tab`} loading="lazy" className="size-full object-cover" />
          </a>
        </li>
      ))}
    </ul>
  );
}
