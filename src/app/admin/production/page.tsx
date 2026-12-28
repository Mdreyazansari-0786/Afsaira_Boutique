import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ActionButton } from "@/components/admin/action-button";
import { AdminPage, GarmentThumb } from "@/components/admin/ui";
import { stagePhotos } from "@/content/account";
import { orderStages, stageIds } from "@/lib/orders/stages";
import { ordersAt } from "@/lib/server/admin/orders";
import { requireStaff } from "@/lib/server/admin/staff";
import { formatRupees } from "@/lib/server/orders";

export const metadata: Metadata = { title: "Production" };

const rails = stageIds.slice(0, stageIds.indexOf("ready") + 1);

const shortDay = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", day: "numeric", month: "short" });

export default async function ProductionPage() {
  await requireStaff("/admin/production", "orders");
  const orders = (await ordersAt([...rails])).filter((o) => !o.shop);
  return (
    <AdminPage title="Production" lead={<p>Every outfit being stitched, the most urgent first. Customers see each move at once.</p>}>
      <div className="board mt-8" role="region" aria-label="Production stages" tabIndex={0}>
        {rails.map((stage, i) => {
          const here = orders.filter((o) => o.stage === stage);
          const next = rails[i + 1];
          return (
            <section key={stage} aria-labelledby={`rail-${stage}`} style={{ "--i": i } as React.CSSProperties}>
              <div data-tilt="deep" className="board-rail">
                <Image src={stagePhotos[stage].image} alt="" fill sizes="20rem" className="object-cover" style={{ objectPosition: stagePhotos[stage].position }} />
              </div>
              <h2 id={`rail-${stage}`} className="mt-3 flex items-baseline justify-between text-2xl">
                {orderStages[stage].label}
                <span className="text-muted font-sans text-base">{here.length}<span className="sr-only"> {here.length === 1 ? "order" : "orders"}</span></span>
              </h2>
              <ul className="mt-3 grid gap-4">
                {here.map((o) => (
                  <li key={o.id} className="border-line border-t pt-4">
                    <div className="flex gap-3">
                      <GarmentThumb garment={o.garmentType} />
                      <div className="min-w-0">
                        <h3 className="mb-1.5 font-serif text-lg leading-tight"><Link href={`/admin/orders/${o.id}`} className="stitch-link" data-on="">{o.garment}</Link></h3>
                        <p className="break-words">{o.name}</p>
                        <p className={o.late ? "text-problem font-medium" : "text-muted"}>{o.expectedBy ? `${o.late ? "Was due" : "Due"} ${shortDay(o.expectedBy)}` : "No date yet"}</p>
                      </div>
                    </div>
                    {stage === "quality-check" ? (
                      <Link href={`/admin/orders/${o.id}#quality`} className="flex min-h-11 items-center font-medium"><span className="stitch-link" data-on="">Check it<span className="sr-only">, {o.garment} for {o.name}</span></span></Link>
                    ) : next ? (
                      <ActionButton action="order.stage" data={{ order: o.id, from: stage, to: next }} label={`Move to ${orderStages[next].label}`} about={`, ${o.garment} for ${o.name}`} />
                    ) : (
                      <Link href={`/admin/orders/${o.id}`} className="flex min-h-11 items-center font-medium"><span className="stitch-link" data-on="">{o.owes ? `${formatRupees(o.total - o.paid)} to pay` : "Send it"}<span className="sr-only">, {o.garment} for {o.name}</span></span></Link>
                    )}
                  </li>
                ))}
                {here.length === 0 && <li className="text-muted border-line border-t pt-4">Empty</li>}
              </ul>
            </section>
          );
        })}
      </div>
    </AdminPage>
  );
}
