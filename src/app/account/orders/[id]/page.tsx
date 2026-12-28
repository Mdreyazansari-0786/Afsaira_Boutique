import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PaymentsList } from "@/components/account/payments-list";
import { PayPanel } from "@/components/account/pay-panel";
import { UpdatesChoice } from "@/components/account/updates-choice";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { CancelOrder } from "@/components/shop/cancel-order";
import { StageFlow } from "@/components/three-d/stage-flow";
import { Notice } from "@/components/ui/notice";
import { Photo } from "@/components/ui/photo";
import { deliveryMethods, isStage } from "@/lib/orders/stages";
import { formatDay, formatRupees } from "@/lib/server/orders";
import { channels, paymentsMode } from "@/lib/server/services";
import { requireCustomer } from "@/lib/server/session";
import { getShopOrder } from "@/lib/server/shop";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

const clock = (value: string) => new Date(value).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });

/** One order from the shop: paying, following and, while it is unpaid, cancelling it. */
export default async function ShopOrderPage({ params }: PageProps<"/account/orders/[id]">) {
  const { id } = await params;
  const customer = await requireCustomer(`/account/orders/${id}`);
  const order = await getShopOrder(customer.uid, id);
  if (!order) notFound();
  const paying = paymentsMode();
  const { address, due, delivery } = order;
  const rows: [string, React.ReactNode][] = [
    ["Pieces", formatRupees(order.subtotal)],
    ["Delivery", order.deliveryFee ? formatRupees(order.deliveryFee) : "Free"],
    ["Total", <strong key="total" className="font-medium">{formatRupees(order.total)}</strong>],
    ["Payment", order.payBy === "cod" ? "Cash on delivery" : order.paid >= order.total ? "Paid online" : order.paid > 0 ? `${formatRupees(order.paid)} received` : order.stage === "cancelled" ? "Not paid" : "Waiting for your payment"],
    ["Going to", [address.name, address.line1, address.line2, address.city, address.state, address.pincode].filter(Boolean).join(", ")],
    ...(delivery ? [["Sent with", [delivery.courier ?? deliveryMethods[delivery.method], delivery.tracking && `tracking number ${delivery.tracking}`].filter(Boolean).join(", ")] as [string, string]] : []),
    ...(order.parcel ? [["Parcel", <span key="parcel">{order.parcel.status}. <a href={order.parcel.link} target="_blank" rel="noreferrer" className="stitch-link font-medium" data-on="">Track it with the courier<span className="sr-only"> (opens in a new tab)</span></a></span>] as [string, React.ReactNode]] : []),
    ...(order.note ? [["Your note", order.note] as [string, string]] : []),
  ];
  return (
    <>
      <Breadcrumbs listed={false} trail={[{ label: "My Account", href: "/account" }, { label: `Order ${order.reference}`, href: `/account/orders/${id}` }]} className="mt-6" />
      <header className="mt-8 max-w-3xl">
        <h1 className="display-1">{order.label}</h1>
        <p className="lead mt-5 max-w-[52ch]">{order.text}</p>
        <p className="text-muted mt-3">{order.reference}{order.placedAt && `, ordered ${formatDay(order.placedAt)}`}</p>
      </header>

      {due && paying !== "off" && (
        <PayPanel
          order={id} amount={due.amount} test={paying === "test"} checking={order.checking} title="Pay for your order" button={`Pay ${formatRupees(due.amount)}`}
          text={`Your order counts once ${formatRupees(due.amount)} has arrived.${order.heldUntil ? ` We keep the pieces for you until ${clock(order.heldUntil)}.` : ""}`}
        />
      )}
      {due && paying === "off" && <Notice className="mt-10">Online payment is switched off at the moment. Please contact us about this order.</Notice>}
      {order.stage === "awaiting-advance" && order.paid === 0 && <CancelOrder id={id} />}

      {order.stage !== "awaiting-advance" && (
        <div className="mt-14"><StageFlow steps={order.steps.map((step) => ({ ...step, date: step.at && formatDay(step.at) }))} current={isStage(order.stage) ? order.stage : null} /></div>
      )}

      <section className="mt-16 grid gap-x-column gap-y-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 className="display-3">Your pieces</h2>
          <ul className="bag-lines mt-5">
            {order.items.map((item) => (
              <li key={item.label} className="bag-line">
                <div className="bg-studio relative aspect-3/4 overflow-hidden"><Photo photo={item.picture} alt="" fill sizes="112px" className="object-cover" /></div>
                <div>
                  <p className="font-serif text-xl leading-tight"><Link href={`/product/${item.slug}`} className="group"><span className="stitch-link">{item.name}</span></Link></p>
                  <p className="text-muted caption mt-1">{[item.size, item.colourName, `${item.quantity} × ${formatRupees(item.price)}`].filter(Boolean).join(", ")}</p>
                </div>
                <p className="text-right tabular-nums">{formatRupees(item.amount)}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-4 lg:col-start-9">
          <h2 className="display-3">Details</h2>
          <dl className="mt-5">
            {rows.map(([label, value]) => <div key={label} className="border-line grid grid-cols-[7rem_1fr] gap-4 border-t py-2.5"><dt className="text-muted">{label}</dt><dd className="min-w-0 break-words">{value}</dd></div>)}
          </dl>
          {order.stage !== "cancelled" && order.stage !== "delivered" && (order.whatsapp || channels().whatsapp) && <UpdatesChoice enquiry={id} on={order.whatsapp} />}
        </div>
      </section>
      <PaymentsList enquiry={id} payments={order.payments} />
    </>
  );
}
