import type { Metadata } from "next";
import { ActionButton } from "@/components/admin/action-button";
import { AdminPage, Empty, Panel, Row, Rows } from "@/components/admin/ui";
import { PhotoStack } from "@/components/three-d/photo-stack";
import { stagePhotos } from "@/content/account";
import { deliveryMethods } from "@/shared/orders/stages";
import { ordersAt } from "@/lib/api/admin";
import type { OrderRow } from "@/lib/api/contract";
import { requireStaff } from "@/lib/api/session";
import { isOpen } from "@/lib/api/website";
import { formatDay, formatRupees } from "@/shared/format";

export const metadata: Metadata = { title: "Delivery" };

const about = (o: OrderRow) => ({ garment: o.garmentType, href: `/admin/orders/${o.id}`, title: `${o.garment} for ${o.name}`, meta: [o.reference, o.city, o.expectedBy && `due ${formatDay(o.expectedBy)}`] });

export default async function DeliveryPage() {
  await requireStaff("/admin/delivery", "orders");
  const [orders, { courier }] = await Promise.all([ordersAt(["confirmed", "ready", "dispatched"]), isOpen()]);
  // Finished pieces from the shop only have to be packed
  const ready = orders.filter((o) => o.step === "dispatch");
  const unpaid = orders.filter((o) => o.step === "balance");
  const sent = orders.filter((o) => o.stage === "dispatched");
  return (
    <AdminPage
      title="Delivery" lead={<p>{courier ? "Open an order to compare couriers and book one. It moves to \"On its way\" when the courier collects it." : "Book the courier yourself, then enter its name and tracking number in the order. Customers see both."}</p>}
      aside={<PhotoStack photos={[stagePhotos.dispatched, stagePhotos["quality-check"], stagePhotos.finishing]} sizes="14rem" className="mr-8 w-44 max-lg:hidden" />}
    >
      <Panel title="Ready to send" className="mt-10">
        {ready.length === 0 && <Empty>Nothing is waiting to be sent.</Empty>}
        <Rows>{ready.map((o) => <Row key={o.id} {...about(o)} state={o.parcel?.state === "booked" ? (o.parcel.status ?? "Courier booked") : o.stage === "confirmed" ? "To pack" : "Ready"} extra={o.parcel?.state === "booked" && o.parcel.courier?.name} urgent={o.parcel?.problem ? "Look at the courier" : o.paid < o.total && `${formatRupees(o.total - o.paid)} ${o.payBy === "cod" ? "to collect in cash" : "left to pay"}`} />)}</Rows>
      </Panel>
      {unpaid.length > 0 && (
        <Panel title="Finished, balance to pay" className="mt-14">
          <p className="text-muted mb-5">These can leave once the balance has arrived.</p>
          <Rows>{unpaid.map((o) => <Row key={o.id} {...about(o)} state={`${formatRupees(o.total - o.paid)} left to pay`} />)}</Rows>
        </Panel>
      )}
      <Panel title="On its way" className="mt-14">
        {sent.length === 0 && <Empty>Nothing is on its way.</Empty>}
        <Rows>
          {sent.map((o) => (
            <Row key={o.id} garment={o.garmentType} href={`/admin/orders/${o.id}`} title={`${o.garment} for ${o.name}`} meta={[o.reference, o.city]} state={o.delivery ? (o.delivery.courier ?? deliveryMethods[o.delivery.method]) : "Sent"} extra={o.delivery?.tracking} urgent={o.parcel?.trouble ? (o.parcel.status ?? "") : false}>
              <ActionButton action="order.stage" data={{ order: o.id, from: "dispatched", to: "delivered" }} label="Mark as delivered" about={`, ${o.garment} for ${o.name}`} />
            </Row>
          ))}
        </Rows>
      </Panel>
    </AdminPage>
  );
}
