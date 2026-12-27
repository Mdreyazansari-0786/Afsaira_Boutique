import type { Metadata } from "next";
import Link from "next/link";
import { DeleteMeasurements } from "@/components/account/delete-measurements";
import { PhotoStack } from "@/components/three-d/photo-stack";
import { ButtonLink } from "@/components/ui/button";
import { PhotoFrame } from "@/components/ui/card";
import { measurementPhotos } from "@/content/account";
import { garmentPhotos } from "@/content/garment-photos";
import type { GarmentChoice } from "@/lib/enquiry/options";
import { inWords, listMeasurements } from "@/lib/server/measurements";
import { formatDay } from "@/lib/server/orders";
import { requireCustomer } from "@/lib/server/session";

export const metadata: Metadata = { title: "Measurements", robots: { index: false } };

export default async function MeasurementsPage() {
  const customer = await requireCustomer("/account/measurements");
  const saved = await listMeasurements(customer.uid);
  return (
    <>
      <h1 className="display-1 mt-12 max-sm:text-[2.5rem] lg:mt-16">Your measurements</h1>
      {saved.length === 0 ? (
        <section className="mt-10 grid items-center gap-x-16 gap-y-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="max-w-[46ch] lead">Nothing here yet. Once you have sent measurements, or we have taken them, they are kept here for your next outfit.</p>
            <ButtonLink href="/custom-stitching" className="mt-8">Start an outfit</ButtonLink>
          </div>
          <PhotoStack photos={measurementPhotos} sizes="(min-width: 64rem) 28vw, 80vw" className="mx-auto w-full max-w-sm lg:col-span-5 lg:col-start-8" />
        </section>
      ) : (
        <>
          <p className="mt-5 max-w-[56ch] lead">The latest for each garment. You can use them again when you start another outfit.</p>
          <ul className="mt-14 grid gap-y-16 lg:mt-20">
            {saved.map((m) => {
              const photo = garmentPhotos[m.garment as GarmentChoice] ?? garmentPhotos.other;
              const girl = m.wearer === "girl";
              const what = `${m.name}${girl ? ", for a girl" : ""}`;
              return (
                <li key={m.id} className="border-line grid gap-x-12 gap-y-8 border-t border-dashed pt-10 sm:grid-cols-[12rem_1fr] lg:grid-cols-[16rem_1fr]">
                  <div className="max-w-64"><PhotoFrame photo={photo.image} position={photo.position} sizes="16rem" shape="aspect-4/5" /></div>
                  <div>
                    <h2 className="display-2">{what}</h2>
                    <p className="text-muted mt-2">{m.byUs ? "Taken or checked by AFSAIRA" : "Your own figures"}, {formatDay(m.at)}</p>
                    <dl className="mt-7 grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-3">
                      {inWords(m.values, m.unit).map(([label, value]) => (
                        <div key={label}><dt className="text-muted caption">{label}</dt><dd className="font-medium">{value}</dd></div>
                      ))}
                    </dl>
                    {m.note && <p className="mt-6 max-w-[60ch] break-words whitespace-pre-line">{m.note}</p>}
                    <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-2">
                      <ButtonLink href={`/custom-stitching?garment=${m.garment}${girl ? "&for=girl" : ""}`} size="small">Start another</ButtonLink>
                      <Link href={`/account/enquiries/${m.enquiryId}`} className="group flex min-h-11 items-center"><span className="stitch-link" data-on="">See the enquiry</span></Link>
                      <DeleteMeasurements id={m.id} what={what} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="text-muted mt-14 max-w-[64ch] caption">Sample photographs. If you delete measurements here, an enquiry or order you have already sent keeps its own copy, because we cut from it.</p>
        </>
      )}
    </>
  );
}
