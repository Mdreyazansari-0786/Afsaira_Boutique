import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/admin/action-button";
import { AdminPage, Empty, Views } from "@/components/admin/ui";
import { PhotoStack } from "@/components/three-d/photo-stack";
import { overviewPhotos } from "@/content/admin";
import { listAlerts } from "@/lib/api/admin";
import { may, requireStaff } from "@/lib/api/session";
import { formatMoment } from "@/shared/format";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage({ searchParams }: PageProps<"/admin/notifications">) {
  const staff = await requireStaff("/admin/notifications");
  const unseen = (await searchParams).show !== "all";
  const alerts = await listAlerts(unseen);
  return (
    <AdminPage
      title="Notifications"
      lead={
        <p>
          New orders, bookings, payments and answers. They are kept here in any case, also when no email is set up.
          {may(staff, ["enquiries", "orders"]) && <> What was sent to customers is under <Link href="/admin/messages" className="stitch-link" data-on="">Sent messages</Link>.</>}
        </p>
      }
      aside={<PhotoStack photos={overviewPhotos} sizes="14rem" className="mr-8 w-44 max-lg:hidden" />}
    >
      <Views label="Which notifications" items={[{ label: "New", href: "/admin/notifications", on: unseen }, { label: "All", href: "/admin/notifications?show=all", on: !unseen }]} />
      {alerts.some((alert) => !alert.seen) && <div className="mt-6"><ActionButton action="alert.seen" data={{ alert: "all" }} label="Mark all as read" /></div>}
      {alerts.length === 0 && <Empty>{unseen ? "Nothing new." : "Nothing has happened yet."}</Empty>}
      <ul className="admin-rows mt-6">
        {alerts.map((alert) => (
          <li key={alert.id} className="!block">
            <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
              <h2 className="font-serif text-xl">
                {!alert.seen && <span className="bg-accent mr-3 inline-block size-2.5 rounded-full align-middle"><span className="sr-only">New: </span></span>}
                <Link href={alert.href} className="stitch-link">{alert.title}</Link>
              </h2>
              <p className="text-muted caption">{alert.at && formatMoment(alert.at)}</p>
            </div>
            <p className="mt-1 max-w-[70ch] break-words">{alert.text}</p>
            {alert.seen ? alert.seenBy && <p className="text-muted caption mt-1">Read by {alert.seenBy}</p> : <ActionButton action="alert.seen" data={{ alert: alert.id }} label="Mark as read" about={alert.title} look="quiet" />}
          </li>
        ))}
      </ul>
    </AdminPage>
  );
}
