import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/admin/action-button";
import { ActionForm } from "@/components/admin/action-form";
import { AdminPage, Call, Empty, Fold, More, Panel, Rows, Views, WhatsApp } from "@/components/admin/ui";
import { PhotoStack } from "@/components/three-d/photo-stack";
import { Notice } from "@/components/ui/notice";
import { appointmentPhotos } from "@/content/account";
import { clock, isVisitType, visitTypes } from "@/lib/booking/slots";
import { todayInIndia } from "@/lib/enquiry/schema";
import type { Settings } from "@/lib/settings";
import { requireStaff } from "@/lib/server/admin/staff";
import { listOpenVisits, listPastVisits, type VisitRow } from "@/lib/server/admin/visits";
import { formatDay } from "@/lib/server/orders";
import { readSettings } from "@/lib/server/site-settings";

export const metadata: Metadata = { title: "Appointments" };

const at = (slot: { date: string; time: string }) => `${formatDay(slot.date)}, ${slot.time}`;

function Visit({ visit: v, booking }: { visit: VisitRow; booking: Settings["booking"] }) {
  const about = `for ${v.name}`;
  const first = v.name.split(/\s+/)[0];
  const times = Object.fromEntries([...new Set([...booking[v.type].times, v.now.time])].filter((time) => /^\d{2}:\d{2}$/.test(time)).sort().map((time) => [time, clock(time)]));
  const slot = [
    { name: "date", label: "Day", type: "date" as const, min: todayInIndia(), start: v.now.date },
    { name: "time", label: "Time", options: times, start: v.now.time in times ? v.now.time : "" },
  ];
  const waits = v.proposed?.by === "staff";
  return (
    <li className="!block">
      <div className="grid gap-x-10 gap-y-3 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <h3 className="font-serif text-xl">{v.name}</h3>
          <p className="text-muted caption">{v.kind}</p>
          <p className="mt-2 font-medium">{v.proposed ? `${waits ? "You proposed" : "They ask for"} ${at(v.proposed)}` : v.confirmed ? at(v.confirmed) : `Asked for ${at(v.asked)}`}</p>
          {v.proposed && <p className="text-muted">{v.confirmed ? `Agreed before: ${at(v.confirmed)}` : `First asked for ${at(v.asked)}`}</p>}
          {v.type === "home" && v.where && <p className="mt-1 break-words">{v.where}</p>}
          <p className="mt-2 flex flex-wrap gap-x-5"><Call phone={v.phone} />{v.email && <a href={`mailto:${v.email}`} className="stitch-link break-all" data-on="">{v.email}</a>}</p>
          {v.enquiryId && <p className="mt-1"><Link href={`/admin/enquiries/${v.enquiryId}`} className="stitch-link" data-on="">See the design, {v.reference}</Link></p>}
          {v.note && <p className="text-muted mt-2 max-w-[60ch] break-words whitespace-pre-line">{v.note}</p>}
        </div>
        <div>
          <Fold label={v.status === "confirmed" ? "Change the time" : waits ? "Confirm it for them" : "Confirm"} open={v.status !== "confirmed" && !waits}>
            <ActionForm key={`${v.now.date}${v.now.time}`} action="appointment.confirm" fixed={{ appointment: v.id }} submit={v.status === "confirmed" ? "Save the new time" : "Confirm this time"} fields={slot} />
          </Fold>
          <Fold label="Propose another time">
            <ActionForm action="appointment.propose" fixed={{ appointment: v.id }} submit="Send the proposal" fields={[...slot, { name: "note", label: "Note for the customer", optional: true, wide: true, maxLength: 300 }]} />
          </Fold>
          <div className="mt-2 flex flex-wrap gap-x-6">
            {v.status === "confirmed" && <ActionButton action="appointment.finish" data={{ appointment: v.id, to: "completed" }} label="Mark as completed" about={about} />}
            {v.status === "confirmed" && v.confirmed && <WhatsApp phone={v.phone} message={`Hello ${first}, your AFSAIRA appointment is confirmed for ${at(v.confirmed)}. Place: ${v.confirmed.place}`} />}
            <ActionButton action="appointment.finish" data={{ appointment: v.id, to: "cancelled" }} label="Cancel" about={about} look="quiet" sure="The customer is told that it is cancelled, and the time is free again." />
          </div>
        </div>
      </div>
    </li>
  );
}

export default async function AppointmentsPage({ searchParams }: PageProps<"/admin/appointments">) {
  await requireStaff("/admin/appointments", "enquiries");
  const { after, type: asked } = await searchParams;
  const type = isVisitType(asked) ? asked : null;
  const [open, past, booking, store] = await Promise.all([listOpenVisits(), listPastVisits(typeof after === "string" ? after : undefined), readSettings("booking"), readSettings("store")]);
  const only = (list: VisitRow[]) => (type ? list.filter((v) => v.type === type) : list);
  const groups = [
    { title: "To answer", list: only(open.requested), none: "No requests are waiting." },
    { title: "Waiting for the customer", list: only(open.proposed), none: null },
    { title: "Confirmed", list: only(open.confirmed), none: "Nothing is booked." },
  ];
  const ended = only(past.rows);
  return (
    <AdminPage
      title="Appointments" lead={<p>A request holds its time but is never confirmed by itself. The customer hears from you once you confirm it or propose another time.</p>}
      aside={<PhotoStack photos={appointmentPhotos} sizes="14rem" className="mr-8 w-44 max-lg:hidden" />}
    >
      {!store.address && <Notice className="mt-8">The store&rsquo;s address is missing, so a store visit cannot be confirmed yet. The owner can add it under Settings, Store and shop.</Notice>}
      <Views label="Kind of appointment" items={[{ label: "All", href: "/admin/appointments", on: !type }, ...(["store", "home"] as const).map((id) => ({ label: id === "store" ? "Store visits" : "Home appointments", href: `/admin/appointments?type=${id}`, on: type === id }))]} />
      {groups.map(({ title, list, none }) => (list.length > 0 || none) && (
        <Panel key={title} title={list.length ? `${title} (${list.length})` : title} className="mt-12">
          {list.length === 0 ? <p className="text-muted">{none}</p> : <Rows>{list.map((v) => <Visit key={v.id} visit={v} booking={booking} />)}</Rows>}
        </Panel>
      ))}
      <Panel title="Completed and cancelled" className="mt-14">
        {ended.length === 0 && <Empty>None{past.rows.length > 0 && type ? ` of ${visitTypes[type].label.toLowerCase()} on this page` : " yet"}.</Empty>}
        <ul>
          {ended.map((v) => (
            <li key={v.id} className="flex flex-wrap justify-between gap-x-6 py-1.5">
              <span>{v.name}, {v.type === "home" ? "at home" : "at the store"}, {formatDay((v.confirmed ?? v.asked).date)}</span>
              <span className="text-muted">{v.label}</span>
            </li>
          ))}
        </ul>
        <More href={past.more && `/admin/appointments?${type ? `type=${type}&` : ""}after=${past.more}`} />
      </Panel>
    </AdminPage>
  );
}
