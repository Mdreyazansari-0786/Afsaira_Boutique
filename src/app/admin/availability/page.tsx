import type { Metadata } from "next";
import Link from "next/link";
import { BookingForm } from "@/components/admin/settings-forms";
import { AdminPage, Panel } from "@/components/admin/ui";
import { may, requireStaff } from "@/lib/server/admin/staff";
import { readSettings } from "@/lib/server/site-settings";

export const metadata: Metadata = { title: "Availability" };

export default async function AvailabilityPage() {
  const staff = await requireStaff("/admin/availability", "enquiries");
  const [{ saved, ...booking }, { areas }] = await Promise.all([readSettings("booking"), readSettings("areas")]);
  return (
    <AdminPage title="Availability" lead={<p>The days and times that customers can ask for. An appointment that is already agreed stays as it is.{!saved && " These are starting values, so check them and save."}</p>}>
      <Panel title="Appointment times" className="mt-10"><BookingForm start={booking} /></Panel>
      <Panel title="Where you make home visits" className="mt-16">
        <p>{areas.length ? areas.map(({ name }) => name).join(", ") : "No area yet, so nobody can ask for a home appointment."}</p>
        {may(staff, "owner") && <p className="mt-2"><Link href="/admin/settings#areas" className="stitch-link font-medium" data-on="">Change the service areas</Link></p>}
      </Panel>
    </AdminPage>
  );
}
