import type { Metadata } from "next";
import { AppointmentForm, CancelAppointment } from "@/components/account/appointments";
import { PhotoStack } from "@/components/three-d/photo-stack";
import { appointmentPhotos } from "@/content/account";
import { formatDay, listAppointments } from "@/lib/server/orders";
import { requireCustomer } from "@/lib/server/session";

export const metadata: Metadata = { title: "Appointments", robots: { index: false } };

export default async function AppointmentsPage() {
  const customer = await requireCustomer("/account/appointments");
  const appointments = await listAppointments(customer.uid);
  return (
    <>
      <h1 className="display-1 mt-12 max-sm:text-[2.75rem] lg:mt-16">Appointments</h1>
      <section className="mt-10">
        <h2 className="sr-only">Your appointments</h2>
        {appointments.length === 0 && <p className="lg:text-lg">You have no appointments. Ask for one below.</p>}
        <ul>
          {appointments.map((a) => (
            <li key={a.id} className="border-line grid gap-x-8 gap-y-1 border-t border-dashed py-5 last:border-b sm:grid-cols-[1fr_1.4fr_auto]">
              <div>
                <h3 className="font-serif text-2xl">{a.purpose}</h3>
                {a.reference && <p className="text-muted text-[0.9375rem]">For {a.reference}</p>}
              </div>
              <div>
                <p>{formatDay(a.date)}, {a.time.toLowerCase()}</p>
                {a.place && <p>{a.place}</p>}
                <p className={a.confirmed ? "font-medium" : "text-muted"}>{a.status}</p>
                {a.note && <p className="text-muted mt-1 break-words whitespace-pre-line">{a.note}</p>}
              </div>
              {a.canCancel && <CancelAppointment id={a.id} what={`${a.purpose} on ${formatDay(a.date)}`} />}
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-20 grid gap-x-16 gap-y-12 lg:mt-28 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 className="display-2">Ask for a day</h2>
          <p className="mt-4 mb-10 max-w-[50ch] lg:text-lg">Suggest a day that suits you. It is not booked until we confirm it.</p>
          <AppointmentForm phone={customer.phone ?? ""} />
        </div>
        <div className="max-lg:hidden lg:col-span-5"><PhotoStack photos={appointmentPhotos} sizes="28vw" className="sticky top-32" /></div>
      </section>
    </>
  );
}
