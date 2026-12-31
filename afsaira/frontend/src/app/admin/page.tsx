import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { NavIcon } from "@/components/admin/nav-icon";
import { History, Panel, Row, Rows } from "@/components/admin/ui";
import { ButtonLink } from "@/components/ui/button";
import { Cloth } from "@/components/ui/cloth";
import { PhotoStack, type StackPhoto } from "@/components/three-d/photo-stack";
import { overviewPhotos, stepPhotos } from "@/content/admin";
import { workflow, type Step } from "@/shared/admin/workflow";
import { readDashboard } from "@/lib/api/admin";
import { may, requireStaff } from "@/lib/api/session";
import { formatDay, formatRupees } from "@/shared/format";

export const metadata: Metadata = { title: "Overview" };

type Task = { count: number; one: string; many: string; href: string };
type Figure = { label: string; value: number; note: string | null | false; href: string };
type Station = { step: Step; count: number; href: string; note?: string | false };

/** One part of the workflow, with how many enquiries or orders stand at each step right now. */
function Stations({ title, stations, wide }: { title: string; stations: Station[]; wide?: boolean }) {
  return (
    <section className="admin-sheet mt-6">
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
                  <span className={`admin-number text-4xl ${count === 0 ? "text-muted" : ""}`}>{count}</span>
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
  const { totals, requests, orders, received, failed, questions, activity, alerts } = await readDashboard();
  const { products, orders: sold, stitching, revenue } = totals;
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
    { count: alerts, one: "new notification", many: "new notifications", href: "/admin/notifications" },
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
    { count: questions ?? 0, one: "question from the contact page", many: "questions from the contact page", href: "/admin/questions" },
    { count: failed ?? 0, one: "message was not sent", many: "messages were not sent", href: "/admin/messages?show=failed" },
  ].filter((task) => task.count > 0);

  const figures: Figure[][] = [
    [
      ...(products ? [{ label: "Products", value: products.total, note: `${products.published} on the website`, href: "/admin/products" }] : []),
      ...(sold ? [
        { label: "Orders", value: sold.total, note: sold.cancelled > 0 && `${sold.cancelled} cancelled`, href: "/admin/orders" },
        { label: "Pending orders", value: sold.pending, note: "Waiting for a payment", href: list("advance") },
        { label: "Confirmed orders", value: sold.confirmed, note: "Paid, or cash on delivery", href: "/admin/orders" },
      ] : []),
    ],
    stitching ? [
      { label: "Stitching bookings", value: stitching.total, note: null, href: "/admin/appointments" },
      { label: "Pending bookings", value: stitching.pending, note: "Waiting for an answer", href: "/admin/appointments" },
      { label: "Confirmed appointments", value: stitching.confirmed, note: null, href: "/admin/appointments" },
    ] : [],
  ].filter((row) => row.length > 0);
  const money = revenue && [
    { label: "Paid online", note: "Confirmed by Razorpay", amount: revenue.online },
    { label: "Cash on delivery", note: "Parcels that have arrived", amount: revenue.codDelivered },
    { label: "Recorded by hand", note: "Cash, UPI or bank, entered by your team", amount: revenue.byHand },
  ];

  return (
    <div className="admin-page">
      <header data-tilt="scene" className="admin-hello on-wine">
        <Cloth kind="silk" />
        <div aria-hidden="true" className="foot-light" />
        <div className="min-w-0">
          <p className="eyebrow">{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" })}</p>
          <h1 className="admin-title mt-3 break-words">Hello, {staff.name.split(/\s+/)[0]}</h1>
          {!(requests || orders || products) ? <p className="text-muted mt-3">Choose where to go from the menu.</p> : tasks.length === 0 ? <p className="text-muted mt-3">Nothing is waiting for you.</p> : (
            <>
              <h2 className="text-muted mt-3">Waiting for you</h2>
              <ul className="mt-4 flex flex-wrap gap-2.5">
                {tasks.map(({ count, one, many, href }) => (
                  <li key={one}><Link href={href} className="admin-task"><strong className="admin-number">{count}</strong> {count === 1 ? one : many}</Link></li>
                ))}
              </ul>
            </>
          )}
          {may(staff, "website") && <ButtonLink href="/admin/products/new" size="small" className="mt-6">Add a product</ButtonLink>}
        </div>
        <PhotoStack photos={overviewPhotos} sizes="16rem" className="mr-8 w-44 shrink-0 max-xl:hidden" />
      </header>
      {figures.map((row) => (
        <dl key={row[0]?.label} className={`mt-6 grid grid-cols-2 gap-4 lg:gap-6 ${row.length === 3 ? "md:grid-cols-3" : "md:grid-cols-4"}`}>
          {row.map(({ label, value, note, href }) => (
            <div key={label} className="admin-tile group">
              {note && <dd className="text-muted caption">{note}</dd>}
              <dt className="mt-2 leading-snug"><Link href={href} className="after:absolute after:inset-0"><span className="stitch-link">{label}</span></Link></dt>
              <dd className="flex items-start justify-between"><span className="admin-number text-5xl">{value}</span><span className="admin-tile-icon"><NavIcon href={href.split("?")[0] ?? href} /></span></dd>
            </div>
          ))}
        </dl>
      ))}
      {revenue && money && (
        <section aria-labelledby="revenue" className="admin-sheet mt-6 grid items-start gap-x-14 gap-y-8 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <h2 id="revenue" className="admin-heading">Revenue</h2>
            <p className="admin-number mt-3 text-5xl">{formatRupees(revenue.total)}</p>
            <p className="text-muted mt-3 max-w-[44ch]">
              Only money that has really arrived, less refunds. {received !== null && <>This month: {formatRupees(received)} in recorded payments. </>}
              {revenue.partial && "Counted from the latest 5,000 payments and orders. "}
              <Link href="/admin/reports" className="stitch-link" data-on="">Reports</Link>
            </p>
          </div>
          <dl className="admin-money">
            {money.map(({ label, note, amount }) => (
              <div key={label}><dt>{label}<span className="text-muted caption block">{note}</span></dt><dd className="tabular-nums">{formatRupees(amount)}</dd></div>
            ))}
            {revenue.codExpected > 0 && <div className="text-muted"><dt>Not counted: cash still to come<span className="caption block">Cash on delivery that has not arrived yet</span></dt><dd className="tabular-nums">{formatRupees(revenue.codExpected)}</dd></div>}
            {revenue.test !== 0 && <div className="text-muted"><dt>Not counted: test payments<span className="caption block">Razorpay test mode, no real money</span></dt><dd className="tabular-nums">{formatRupees(revenue.test)}</dd></div>}
          </dl>
        </section>
      )}
      {requests && <Stations title="Designs and quotations" stations={before} />}
      {orders && <Stations title="Orders" stations={after} wide />}
      <div className="mt-6 gap-6 *:mb-6 *:break-inside-avoid xl:columns-2">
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
        {activity && (
          <Panel title="Recent activity">
            {activity.length === 0 ? <p className="text-muted">Nothing has happened yet.</p> : <History entries={activity.slice(0, 8)} links />}
          </Panel>
        )}
      </div>
    </div>
  );
}
