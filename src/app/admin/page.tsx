import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AdminPage, Empty, Panel, Row, Rows } from "@/components/admin/ui";
import { PhotoStack } from "@/components/three-d/photo-stack";
import { overviewPhotos, taskPhotos } from "@/content/admin";
import { countRequests } from "@/lib/server/admin/enquiries";
import { countFailedMessages } from "@/lib/server/admin/messages";
import { countOrders } from "@/lib/server/admin/orders";
import { may, requireStaff } from "@/lib/server/admin/staff";
import { formatDay } from "@/lib/server/orders";

export const metadata: Metadata = { title: "Overview" };

type Task = { photo: keyof typeof taskPhotos; count: number; one: string; many: string; href: string };

export default async function OverviewPage() {
  const staff = await requireStaff("/admin");
  const [requests, orders, unsent] = await Promise.all([
    may(staff, "enquiries") ? countRequests() : null,
    may(staff, ["orders", "money"]) ? countOrders() : null,
    may(staff, ["enquiries", "orders"]) ? countFailedMessages() : 0,
  ]);
  const makes = may(staff, "orders");
  const tasks: Task[] = [
    ...(requests
      ? ([
          { photo: "fresh", count: requests.fresh, one: "enquiry to answer", many: "enquiries to answer", href: "/admin/enquiries" },
          { photo: "changes", count: requests.changes, one: "customer asked for changes", many: "customers asked for changes", href: "/admin/enquiries" },
          { photo: "visits", count: requests.visitsToConfirm, one: "appointment to confirm", many: "appointments to confirm", href: "/admin/appointments" },
        ] as const)
      : []),
    ...(orders
      ? ([
          { photo: "late", count: orders.late, one: "order past its date", many: "orders past their date", href: makes ? "/admin/production" : "/admin/orders" },
          { photo: "advance", count: orders.advance, one: "order waiting for its advance", many: "orders waiting for an advance", href: "/admin/orders" },
          { photo: "ready", count: orders.ready, one: "outfit ready to send", many: "outfits ready to send", href: makes ? "/admin/delivery" : "/admin/orders" },
        ] as const)
      : []),
    { photo: "unsent" as const, count: unsent, one: "message not sent", many: "messages not sent", href: "/admin/messages?show=failed" },
  ].filter((task) => task.count > 0);

  const facts = [
    requests && `${requests.waiting} ${requests.waiting === 1 ? "quotation is" : "quotations are"} with customers`,
    orders && `${orders.making} ${orders.making === 1 ? "outfit is" : "outfits are"} being made`,
    orders && orders.unpaid > 0 && `${orders.unpaid} finished ${orders.unpaid === 1 ? "order has" : "orders have"} money left to pay`,
  ].filter(Boolean);

  return (
    <AdminPage
      title={`Hello, ${staff.name.split(/\s+/)[0]}`}
      lead={<p className="lg:text-lg">{facts.length > 0 ? `${facts.join(". ")}.` : "Choose where to go from the menu."}</p>}
      aside={<PhotoStack photos={overviewPhotos} sizes="16rem" className="mr-10 w-52 max-lg:hidden" />}
    >
      {(requests || orders) && (
        <section className="mt-12">
          <h2 className="admin-heading">Needs you</h2>
          {tasks.length === 0 && <Empty>Nothing is waiting for you.</Empty>}
          <ul className="mt-6 grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 xl:grid-cols-4">
            {tasks.map(({ photo, count, one, many, href }) => {
              const { image, position }: { image: (typeof taskPhotos)["fresh"]["image"]; position?: string } = taskPhotos[photo];
              return (
                <li key={photo} className="group relative">
                  <div data-tilt="card" className="aspect-5/4 overflow-hidden">
                    <Image src={image} alt="" fill sizes="(min-width: 80rem) 16rem, 45vw" className="object-cover" style={{ objectPosition: position }} />
                  </div>
                  <h3 className="mt-3">
                    <Link href={href} className="flex items-baseline gap-3 after:absolute after:inset-0">
                      <span className="font-serif text-4xl leading-none">{count}</span>
                      <span className="stitch-link font-sans">{count === 1 ? one : many}</span>
                    </Link>
                  </h3>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <div className="mt-16 grid gap-x-12 gap-y-14 xl:grid-cols-2">
        {requests && (
          <Panel title="Next appointments">
            {requests.nextVisits.length === 0 && <p className="text-muted">No confirmed appointments ahead.</p>}
            <Rows>
              {requests.nextVisits.map((v) => (
                <Row key={v.id} href="/admin/appointments" title={v.name} meta={[v.purpose, v.confirmed?.place]} state={v.confirmed ? `${formatDay(v.confirmed.date)}, ${v.confirmed.time}` : ""} />
              ))}
            </Rows>
          </Panel>
        )}
        {orders && (
          <Panel title="Due within seven days">
            {orders.soon.length === 0 && <p className="text-muted">No outfit is due this week.</p>}
            <Rows>
              {orders.soon.map((o) => (
                <Row key={o.id} garment={o.garmentType} href={`/admin/orders/${o.id}`} title={`${o.garment} for ${o.name}`} meta={[o.reference, formatDay(o.expectedBy)]} state={o.label} urgent={o.late && "Past its date"} />
              ))}
            </Rows>
          </Panel>
        )}
      </div>
    </AdminPage>
  );
}
