import type { Metadata } from "next";
import { ActionButton } from "@/components/admin/action-button";
import { AdminPage, Empty, Panel, Row, Rows } from "@/components/admin/ui";
import { PhotoStack } from "@/components/three-d/photo-stack";
import { stagePhotos } from "@/content/account";
import { deliveryMethods } from "@/lib/orders/stages";
import { ordersAt } from "@/lib/server/admin/orders";
import { requireStaff } from "@/lib/server/admin/staff";
import { formatDay, formatRupees } from "@/lib/server/orders";
import { courierService } from "@/lib/server/services";

export const metadata: Metadata = { title: "Delivery" };

export default async function DeliveryPage() {
  await requireStaff("/admin/delivery", "orders");
  const orders = await ordersAt(["ready", "dispatched"]);
  const ready = orders.filter((o) => o.stage === "ready");
  const sent = orders.filter((o) => o.stage === "dispatched");
  return (
    <AdminPage
      title="Delivery" lead={<p>{courierService() ? "Open an order to compare couriers and book one. It moves to \"On its way\" when the courier collects it." : "Book the courier yourself, then enter its name and tracking number in the order. Customers see both."}</p>}
      aside={<PhotoStack photos={[stagePhotos.dispatched, stagePhotos.ready, stagePhotos.finishing]} sizes="14rem" className="mr-8 w-44 max-lg:hidden" />}
    >
      <Panel title="Ready to send" className="mt-10">
        {ready.length === 0 && <Empty>No outfit is waiting to be sent.</Empty>}
        <Rows>
          {ready.map((o) => <Row key={o.id} garment={o.garmentType} href={`/admin/orders/${o.id}`} title={`${o.garment} for ${o.name}`} meta={[o.reference, o.city, `due ${formatDay(o.expectedBy)}`]} state={o.parcel?.state === "booked" ? (o.parcel.status ?? "Courier booked") : "Ready"} extra={o.parcel?.state === "booked" && o.parcel.courier?.name} urgent={o.parcel?.problem ? "Look at the courier" : o.paid < o.total && `${formatRupees(o.total - o.paid)} left to pay`} />)}
        </Rows>
      </Panel>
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
