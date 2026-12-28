import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AdminPage, History, Panel, Row, Rows } from "@/components/admin/ui";
import { PhotoStack, type StackPhoto } from "@/components/three-d/photo-stack";
import { overviewPhotos, stepPhotos } from "@/content/admin";
import { workflow, type Step } from "@/lib/admin/workflow";
import { countRequests } from "@/lib/server/admin/enquiries";
import { countFailedMessages } from "@/lib/server/admin/messages";
import { countOrders, receivedThisMonth } from "@/lib/server/admin/orders";
import { may, requireStaff } from "@/lib/server/admin/staff";
import { listActivity } from "@/lib/server/activity";
import { formatDay, formatRupees } from "@/lib/server/orders";
import { countQuestions } from "@/lib/server/questions";

export const metadata: Metadata = { title: "Overview" };

type Task = { count: number; one: string; many: string; href: string };
type Station = { step: Step; count: number; href: string; note?: string | false };

/** One part of the workflow, with how many enquiries or orders stand at each step right now. */
function Stations({ title, stations, wide }: { title: string; stations: Station[]; wide?: boolean }) {
  return (
    <section className="mt-12">
      <h2 className="admin-heading">{title}</h2>
      <ol className={`mt-5 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-4 ${wide ? "xl:grid-cols-7" : "gap-x-5"}`}>
        {stations.map(({ step, count, href, note }) => {
          const { image, position }: StackPhoto = stepPhotos[step];
          return (
            <li key={step} className="group relative">
              <div data-tilt="card" className={`overflow-hidden ${wide ? "aspect-5/3 xl:aspect-5/4" : "aspect-5/3 xl:aspect-5/2"}`}>
                <Image src={image} alt="" fill sizes="(min-width: 80rem) 18rem, 45vw" className="object-cover" style={{ objectPosition: position }} />
              </div>
              <h3 className="mt-2.5">
                <Link href={href} className="flex flex-col after:absolute after:inset-0">
                  <span className={`font-serif text-4xl leading-none ${count === 0 ? "text-muted" : ""}`}>{count}</span>
                  <span className="mt-1 font-sans leading-snug"><span className="stitch-link">{workflow[step]}</span></span>
                </Link>
              </h3>
              {note && <p className="text-muted caption">{note}</p>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export default async function OverviewPage() {
  const staff = await requireStaff("/admin");
  const [requests, orders, unsent, questions, received, recent] = await Promise.all([
    may(staff, "enquiries") ? countRequests() : null,
    may(staff, ["orders", "money"]) ? countOrders() : null,
    may(staff, ["enquiries", "orders"]) ? countFailedMessages() : 0,
    may(staff, "enquiries") ? countQuestions() : 0,
    may(staff, "money") ? receivedThisMonth() : null,
    may(staff, "owner") ? listActivity() : null,
  ]);
  const makes = may(staff, "orders");
  const list = (view: string) => `/admin/orders?view=${view}`;
  const before: Station[] = requests
    ? [
        { step: "new", count: requests.fresh, href: "/admin/enquiries?view=new" },
        { step: "review", count: requests.review + requests.changes, href: "/admin/enquiries?view=review", note: requests.drafts > 0 && `${requests.drafts} ${requests.drafts === 1 ? "draft" : "drafts"} saved` },
        { step: "info", count: requests.info, href: "/admin/enquiries?view=info" },
        { step: "approval", count: requests.waiting, href: "/admin/enquiries?view=waiting" },
      ]
    : [];
  const after: Station[] = orders
    ? [
        { step: "advance", count: orders.advance, href: list("advance") },
        { step: "production", count: orders.production, href: makes ? "/admin/production" : list("making") },
        { step: "quality", count: orders.quality, href: list("quality") },
        { step: "balance", count: orders.balance, href: makes ? "/admin/delivery" : list("ready") },
        { step: "dispatch", count: orders.dispatch, href: makes ? "/admin/delivery" : list("ready") },
        { step: "way", count: orders.way, href: makes ? "/admin/delivery" : list("sent") },
        { step: "delivered", count: orders.delivered, href: list("delivered") },
      ]
    : [];
  const tasks: Task[] = [
    ...(requests
      ? [
          { count: requests.fresh, one: "new stitching request to read", many: "new stitching requests to read", href: "/admin/enquiries?view=new" },
          { count: requests.changes, one: "customer asked for changes to a quotation", many: "customers asked for changes to a quotation", href: "/admin/quotations?view=changes" },
          { count: requests.visitsToConfirm, one: "appointment to answer", many: "appointments to answer", href: "/admin/appointments" },
        ]
      : []),
    ...(orders
      ? [
          { count: orders.late, one: "order is past its date", many: "orders are past their date", href: makes ? "/admin/production" : "/admin/orders" },
          { count: orders.quality, one: "outfit to check", many: "outfits to check", href: list("quality") },
          { count: orders.dispatch, one: "parcel to pack or send", many: "parcels to pack or send", href: makes ? "/admin/delivery" : list("ready") },
        ]
      : []),
    { count: questions, one: "question from the contact page", many: "questions from the contact page", href: "/admin/questions" },
    { count: unsent, one: "message was not sent", many: "messages were not sent", href: "/admin/messages?show=failed" },
  ].filter((task) => task.count > 0);

  const figures = [
    ...(orders ? [
      { label: "Orders so far", value: String(orders.total), href: "/admin/orders" },
      { label: "Waiting for payment", value: String(orders.unpaid), href: list("advance") },
      { label: "Confirmed, not yet delivered", value: String(orders.confirmed), href: "/admin/orders" },
    ] : []),
    ...(requests ? [
      { label: "Appointments to answer", value: String(requests.visitsToConfirm), href: "/admin/appointments" },
      { label: "Appointments confirmed", value: String(requests.visitsConfirmed), href: "/admin/appointments" },
    ] : []),
    ...(received !== null ? [{ label: "Received this month", value: formatRupees(received), href: "/admin/payments" }] : []),
  ];

  return (
    <AdminPage
      title={`Hello, ${staff.name.split(/\s+/)[0]}`}
      lead={
        requests || orders ? (
          tasks.length === 0 ? <p className="lead">Nothing is waiting for you.</p> : (
            <>
              <h2 className="sr-only">Needs you</h2>
              <ul className="mt-2 grid gap-x-10 sm:grid-cols-2">
                {tasks.map(({ count, one, many, href }) => (
                  <li key={one}><Link href={href} className="flex min-h-11 items-center"><span className="stitch-link" data-on=""><strong className="font-medium">{count}</strong> {count === 1 ? one : many}</span></Link></li>
                ))}
              </ul>
            </>
          )
        ) : <p className="lead">Choose where to go from the menu.</p>
      }
      aside={<PhotoStack photos={overviewPhotos} sizes="16rem" className="mr-10 w-44 max-lg:hidden" />}
    >
      {figures.length > 0 && (
        <dl className="border-line mt-12 grid grid-cols-2 gap-x-8 gap-y-8 border-y py-8 md:grid-cols-3 2xl:grid-cols-6">
          {figures.map(({ label, value, href }) => (
            <div key={label} className="group relative flex flex-col-reverse justify-end">
              <dt className="mt-1.5 leading-snug"><Link href={href} className="after:absolute after:inset-0"><span className="stitch-link">{label}</span></Link></dt>
              <dd className="font-serif text-4xl leading-none tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {requests && <Stations title="Custom stitching requests" stations={before} />}
      {orders && <Stations title="Orders" stations={after} wide />}
      <div className="mt-16 grid gap-x-12 gap-y-14 xl:grid-cols-2">
        {requests && (
          <Panel title="Next appointments">
            {requests.nextVisits.length === 0 && <p className="text-muted">No confirmed appointments ahead.</p>}
            <Rows>
              {requests.nextVisits.map((v) => (
                <Row key={v.id} href="/admin/appointments" title={v.name} meta={[v.kind, v.confirmed?.place]} state={v.confirmed ? `${formatDay(v.confirmed.date)}, ${v.confirmed.time}` : ""} />
              ))}
            </Rows>
          </Panel>
        )}
        {orders && (
          <Panel title="Due within seven days">
            {orders.soon.length === 0 && <p className="text-muted">No outfit is due this week.</p>}
            <Rows>
              {orders.soon.map((o) => (
                <Row key={o.id} garment={o.garmentType} href={`/admin/orders/${o.id}`} title={`${o.garment} for ${o.name}`} meta={[o.reference, o.expectedBy && formatDay(o.expectedBy)]} state={o.label} urgent={o.late && "Past its date"} />
              ))}
            </Rows>
          </Panel>
        )}
        {recent && (
          <Panel title="Recent activity">
            {recent.entries.length === 0 ? <p className="text-muted">Nothing has happened yet.</p> : <History entries={recent.entries.slice(0, 8)} links />}
          </Panel>
        )}
      </div>
    </AdminPage>
  );
}
