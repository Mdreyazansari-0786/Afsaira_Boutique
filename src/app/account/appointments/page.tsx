import type { Metadata } from "next";
import { Visit } from "@/components/booking/visit-answers";
import { PhotoStack } from "@/components/three-d/photo-stack";
import { ButtonLink } from "@/components/ui/button";
import { appointmentPhotos } from "@/content/account";
import { visitCard } from "@/lib/booking/words";
import { listAppointments } from "@/lib/server/bookings";
import { requireCustomer } from "@/lib/server/session";

export const metadata: Metadata = { title: "Appointments", robots: { index: false } };

export default async function AppointmentsPage() {
  const customer = await requireCustomer("/account/appointments");
  const visits = (await listAppointments(customer.uid)).map(visitCard);
  const open = visits.filter((visit) => visit.open);
  const past = visits.filter((visit) => !visit.open);
  return (
    <>
      <div className="mt-12 flex flex-wrap items-end justify-between gap-x-10 gap-y-6 lg:mt-16">
        <h1 className="display-1 max-sm:text-[2.75rem]">Appointments</h1>
        <ButtonLink href="/custom-stitching" variant={open.length ? "outline" : "solid"}>Book an appointment</ButtonLink>
      </div>
      <div className="mt-12 grid gap-x-16 gap-y-12 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {open.length === 0 && <p className="lead">You have no open appointments.</p>}
          <ul>{open.map((visit) => <li key={visit.id}><Visit visit={visit} /></li>)}</ul>
          {past.length > 0 && (
            <section className="mt-16">
              <h2 className="display-3">Earlier</h2>
              <ul className="mt-5">{past.map((visit) => <li key={visit.id}><Visit visit={visit} /></li>)}</ul>
            </section>
          )}
        </div>
        <div className="max-lg:hidden lg:col-span-4"><PhotoStack photos={appointmentPhotos} sizes="28vw" className="sticky top-32" /></div>
      </div>
    </>
  );
}
