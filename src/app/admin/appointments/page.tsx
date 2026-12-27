import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/admin/action-button";
import { ActionForm } from "@/components/admin/action-form";
import { AdminPage, Call, Empty, Fold, More, Panel, Rows, WhatsApp } from "@/components/admin/ui";
import { PhotoStack } from "@/components/three-d/photo-stack";
import { site } from "@/config/site";
import { appointmentPhotos } from "@/content/account";
import { todayInIndia } from "@/lib/enquiry/schema";
import { listOpenVisits, listPastVisits, type VisitRow } from "@/lib/server/admin/enquiries";
import { requireStaff } from "@/lib/server/admin/staff";
import { formatDay } from "@/lib/server/orders";

export const metadata: Metadata = { title: "Appointments" };

function Visit({ visit: v }: { visit: VisitRow }) {
  const about = `for ${v.name}`;
  const first = v.name.split(/\s+/)[0];
  const confirm = (
    <ActionForm
      action="appointment.confirm" fixed={{ appointment: v.id }} submit={v.confirmed ? "Save the new time" : "Confirm"}
      fields={[
        { name: "date", label: "Day", type: "date", min: todayInIndia(), start: v.confirmed?.date ?? v.asked.date },
        { name: "time", label: "Time", type: "time" },
        { name: "place", label: "Place", start: v.confirmed?.place ?? site.contact.address ?? "", wide: true, maxLength: 200 },
      ]}
    />
  );
  return (
    <li className="!block">
      <div className="grid gap-x-10 gap-y-3 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <h3 className="font-serif text-xl">{v.purpose}: {v.name}</h3>
          <p className="font-medium">{v.confirmed ? `${formatDay(v.confirmed.date)}, ${v.confirmed.time}` : `Asked for ${formatDay(v.asked.date)}, ${v.asked.time}`}</p>
          {v.confirmed && <p>{v.confirmed.place}</p>}
          {v.where && <p className="text-muted break-words">Customer is at: {v.where}</p>}
          <p className="mt-1"><Call phone={v.phone} /></p>
          {v.enquiryId && <p className="mt-1"><Link href={`/admin/enquiries/${v.enquiryId}`} className="stitch-link" data-on="">Enquiry {v.reference}</Link></p>}
          {v.note && <p className="text-muted mt-2 break-words whitespace-pre-line">{v.note}</p>}
        </div>
        <div>
          {v.confirmed ? <Fold label="Change the time or place">{confirm}</Fold> : confirm}
          <div className="mt-2 flex flex-wrap gap-x-6">
            {v.confirmed && <WhatsApp phone={v.phone} label="Tell them on WhatsApp" message={`Hello ${first}, your AFSAIRA appointment is confirmed for ${formatDay(v.confirmed.date)} at ${v.confirmed.time}. Place: ${v.confirmed.place}`} />}
            {v.confirmed && <ActionButton action="appointment.finish" data={{ appointment: v.id, to: "completed" }} label="Mark as done" about={about} />}
            <ActionButton action="appointment.finish" data={{ appointment: v.id, to: "cancelled" }} label="Cancel" about={about} look="quiet" sure="The customer sees that it is cancelled. Tell them why yourself." />
          </div>
        </div>
      </div>
    </li>
  );
}

export default async function AppointmentsPage({ searchParams }: PageProps<"/admin/appointments">) {
  await requireStaff("/admin/appointments", "enquiries");
  const { after } = await searchParams;
  const [{ requested, confirmed }, past] = await Promise.all([listOpenVisits(), listPastVisits(typeof after === "string" ? after : undefined)]);
  return (
    <AdminPage
      title="Appointments" lead={<p>Customers see the day, time and place as soon as you confirm. No message is sent by itself yet, so tell them too.</p>}
      aside={<PhotoStack photos={appointmentPhotos} sizes="14rem" className="mr-8 w-44 max-lg:hidden" />}
    >
      <Panel title="To confirm" className="mt-10">
        {requested.length === 0 ? <p className="text-muted">No requests are waiting.</p> : <Rows>{requested.map((v) => <Visit key={v.id} visit={v} />)}</Rows>}
      </Panel>
      <Panel title="Confirmed" className="mt-14">
        {confirmed.length === 0 ? <p className="text-muted">Nothing is booked.</p> : <Rows>{confirmed.map((v) => <Visit key={v.id} visit={v} />)}</Rows>}
      </Panel>
      <Panel title="Past and cancelled" className="mt-14">
        {past.rows.length === 0 && <Empty>None yet.</Empty>}
        <ul>
          {past.rows.map((v) => (
            <li key={v.id} className="flex flex-wrap justify-between gap-x-6 py-1.5">
              <span>{v.purpose}: {v.name}, {formatDay(v.confirmed?.date ?? v.asked.date)}</span>
              <span className="text-muted">{v.label}</span>
            </li>
          ))}
        </ul>
        <More href={past.more && `/admin/appointments?after=${past.more}`} />
      </Panel>
    </AdminPage>
  );
}
