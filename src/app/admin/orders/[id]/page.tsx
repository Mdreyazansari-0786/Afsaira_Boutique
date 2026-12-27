import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Notice } from "@/components/ui/notice";
import { ActionButton } from "@/components/admin/action-button";
import { ActionForm } from "@/components/admin/action-form";
import { CourierPanel } from "@/components/admin/courier-panel";
import { QualityForm } from "@/components/admin/quality-form";
import { AdminPage, Call, Facts, Fold, Measured, Panel, RecordHistory, ReferencePictures, WhatsApp, WorkflowLine } from "@/components/admin/ui";
import { StageFlow } from "@/components/three-d/stage-flow";
import { site } from "@/config/site";
import { todayInIndia } from "@/lib/enquiry/schema";
import { deliveryMethods, isStage, orderStages, orderWords, paymentMethods, qualityChecks, stageIds } from "@/lib/orders/stages";
import { getOrderForStaff } from "@/lib/server/admin/orders";
import { may, requireStaff } from "@/lib/server/admin/staff";
import { formatDay, formatRupees } from "@/lib/server/orders";
import { refundStates } from "@/lib/server/receipts";
import { courierService, paymentsMode, razorpayMode } from "@/lib/server/services";

export const metadata: Metadata = { title: "Order" };

export default async function OrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  const { id } = await params;
  const staff = await requireStaff(`/admin/orders/${id}`, ["orders", "money"]);
  const order = await getOrderForStaff(id);
  if (!order) notFound();
  const { stage, contact, address, delivery, payments } = order;
  const makes = may(staff, "orders");
  const money = may(staff, "money");
  const at = isStage(stage) ? stageIds.indexOf(stage) : -1;
  // The quality check is passed with its own list, and sending needs the delivery details
  const next = at >= 0 && at < stageIds.indexOf("quality-check") ? stageIds[at + 1] : undefined;
  const back = at > 0 ? stageIds[at - 1] : undefined;
  const left = order.total - order.paid;
  const first = contact.name.split(/\s+/)[0];
  const move = (to: string, label: string, look: "button" | "quiet", sure?: string) => <ActionButton key={to} action="order.stage" data={{ order: id, from: stage, to }} label={label} look={look} sure={sure} />;
  const parcel = order.parcel;
  const paymentsKeys = razorpayMode();
  const byShiprocket = Boolean(courierService());
  const held = parcel?.state === "booked" || parcel?.state === "booking" || parcel?.state === "stuck";
  const sendForm = (
    <ActionForm
      action="order.dispatch" fixed={{ order: id }} submit={stage === "ready" ? "Mark as sent" : "Save delivery"}
      fields={[
        { name: "method", label: "How", options: { ...deliveryMethods }, start: delivery?.method ?? "courier" },
        { name: "courier", label: "Courier", start: delivery?.courier ?? "", when: ["method", "courier"], maxLength: 60 },
        { name: "tracking", label: "Tracking number", optional: true, start: delivery?.tracking ?? "", when: ["method", "courier"], maxLength: 60 },
      ]}
    />
  );

  return (
    <AdminPage
      title={`${order.garment} for ${contact.name}`}
      lead={
        <>
          <p className="text-muted">{order.reference}{order.createdAt && `, approved ${formatDay(order.createdAt)}`}</p>
          <p className="mt-4 text-lg font-medium">{order.label}</p>
          {order.late && <p className="text-problem font-medium">Past its date of {formatDay(order.expectedBy)}</p>}
          {order.cancelled && <p>Reason: {order.cancelled}</p>}
          {order.erasedAt && <p>Pictures and measurements deleted at the request of the customer, {formatDay(order.erasedAt)}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-x-6">
            <WhatsApp phone={contact.phone} message={`Hello ${first}, your AFSAIRA order ${order.reference} is now at: ${order.label}. See its progress: ${site.url}/track-order`} />
            {may(staff, "enquiries") && <Link href={`/admin/enquiries/${id}`} className="stitch-link font-medium" data-on="">Open the enquiry</Link>}
          </div>
          <WorkflowLine step={order.step} />
        </>
      }
    >
      <section className="mt-10">
        <h2 className="sr-only">Progress</h2>
        <StageFlow steps={order.steps.map((s) => ({ ...s, date: s.at && formatDay(s.at) }))} current={isStage(stage) ? stage : null} />
        {makes && (
          <div className="mt-8 flex flex-wrap items-center gap-x-7">
            {next && move(next, `Move to ${orderStages[next].label}`, "button")}
            {stage === "dispatched" && move("delivered", "Mark as delivered", "button")}
            {stage === "cancelled" && !order.erasedAt && move("confirmed", "Open this order again", "button")}
            {back && !order.erasedAt && move(back, `Back to ${orderStages[back].label}`, "quiet")}
            {stage === "awaiting-advance" && <p>Work can start once the advance of {formatRupees(order.advance)} has been recorded.</p>}
          </div>
        )}
        {makes && stage === "quality-check" && (
          <div id="quality" className="mt-9 scroll-mt-24">
            <h3 className="admin-heading mb-4">Check the outfit</h3>
            <QualityForm order={id} />
          </div>
        )}
        {stage === "ready" && order.owes && (
          <div className="mt-6 max-w-2xl">
            <Notice>{formatRupees(left)} is still left to pay. The outfit can leave once that has arrived{money ? " and is recorded below under Payments" : ""}.</Notice>
            {money && (
              <div className="mt-4">
                <Fold label="Let it leave before it is paid">
                  <ActionForm action="order.release" fixed={{ order: id }} submit="Let it leave" fields={[{ name: "reason", label: "Why?", hint: "For example, they pay when they collect it. Only staff see this, and the money stays due.", wide: true, maxLength: 300 }]} />
                </Fold>
              </div>
            )}
          </div>
        )}
        {makes && stage === "ready" && !order.owes && (
          <div className="mt-6">
            <h3 className="mb-4 font-medium">Send it</h3>
            {left > 0 && <Notice className="mb-5">{formatRupees(left)} is still left to pay. It may leave anyway: {order.released}</Notice>}
            {byShiprocket || held ? (
              <>
                <CourierPanel order={id} total={order.total} parcel={parcel} ready />
                {!held && <div className="mt-6"><Fold label="Send it another way">{sendForm}</Fold></div>}
              </>
            ) : sendForm}
          </div>
        )}
      </section>

      <div className="mt-16 grid gap-x-14 gap-y-14 xl:grid-cols-2">
        <Panel title="Payments">
          <Facts rows={[["Total", formatRupees(order.total)], ["Advance", order.advance ? formatRupees(order.advance) : "None"], ["Received", formatRupees(order.paid)], ["Left to pay", stage === "cancelled" ? null : formatRupees(left)]]} />
          <ul className="mt-5">
            {payments.map((p) => (
              <li key={p.id} className="border-line border-t border-dashed py-3">
                <p className={p.voided ? "text-muted line-through" : ""}>{p.kind === "refund" && "Refund of "}{formatRupees(p.amount)}, {p.method}, {formatDay(p.paidOn)}</p>
                {p.note && <p className="text-muted caption break-words">{p.note}</p>}
                <p className="text-muted caption">Recorded by {p.by}{p.voided && `. Crossed out: ${p.voided}`}</p>
                {p.refunds.map((r) => <p key={r.id} className={`caption ${r.state === "failed" ? "text-problem font-medium" : ""}`}>Refund of {formatRupees(r.amount)}, {formatDay(r.on)}: {refundStates[r.state].toLowerCase()}{r.state === "failed" && ". Look at it in Razorpay"}</p>)}
                {money && (
                  <div className="flex flex-wrap items-center gap-x-6">
                    <Link href={`/admin/orders/${id}/receipts/${p.id}`} className="flex min-h-11 items-center font-medium"><span className="stitch-link" data-on="">{p.kind === "refund" ? "Refund note" : "Receipt"}<span className="sr-only"> {p.receipt}</span></span></Link>
                    {p.online && p.kind === "received" && paymentsKeys !== "off" && <ActionButton action="payment.check" data={{ payment: p.id }} label="Look up refunds" about={`of ${formatRupees(p.amount)}`} look="quiet" />}
                  </div>
                )}
                {money && !p.voided && !p.online && (
                  <Fold label="This is a mistake">
                    <ActionForm action="payment.void" fixed={{ payment: p.id }} submit="Cross it out" fields={[{ name: "reason", label: "What was wrong?", wide: true, maxLength: 200 }]} />
                  </Fold>
                )}
              </li>
            ))}
          </ul>
          {money && (
            <div className="mt-6">
              <Fold label="Record a payment" open={stage === "awaiting-advance" || (stage === "ready" && order.owes)}>
                <p className="text-muted mb-5">Only money that has really arrived or been given back. {paymentsMode() !== "off" && " Payments through the website appear here by themselves."}</p>
                <ActionForm
                  action="payment.add" fixed={{ order: id }} withId again submit="Record it" done="Recorded."
                  fields={[
                    { name: "kind", label: "What happened", options: stage === "cancelled" ? { refund: "We gave money back" } : { received: "We received money", refund: "We gave money back" }, start: stage === "cancelled" ? "refund" : "received" },
                    { name: "amount", label: "Amount in rupees", type: "money", maxLength: 12 },
                    { name: "method", label: "How", options: { ...paymentMethods } },
                    { name: "paidOn", label: "Day", type: "date", max: todayInIndia(), start: todayInIndia() },
                    { name: "note", label: "Note", hint: "Such as the UPI reference. No card numbers.", optional: true, wide: true, maxLength: 200 },
                  ]}
                />
              </Fold>
              {stage === "awaiting-advance" && <ActionButton action="order.waive" data={{ order: id }} label="Start without the full advance" look="quiet" sure="Work can begin straight away. The rest is paid later." />}
            </div>
          )}
        </Panel>

        <Panel title="Delivery">
          {parcel?.state === "booked" && stage !== "ready" && <div className="mb-8"><CourierPanel order={id} total={order.total} parcel={parcel} /></div>}
          <Facts
            rows={[
              ["To", address.name], ["Mobile", <Call key="call" phone={address.phone} />],
              ["Address", [address.line1, address.line2, address.city, address.state, address.pincode].filter(Boolean).join(", ")],
              ["Sent by", delivery && (delivery.courier ?? deliveryMethods[delivery.method])], ["Tracking", delivery?.tracking], ["Ready by about", formatDay(order.expectedBy)],
            ]}
          />
          {makes && stage !== "cancelled" && stage !== "delivered" && (
            <div className="mt-6">
              {stage === "dispatched" && <Fold label="Correct the delivery">{sendForm}</Fold>}
              <Fold label="Change the date">
                <ActionForm key={order.expectedBy} action="order.date" fixed={{ order: id }} submit="Save the date" fields={[{ name: "expectedBy", label: "Ready by about", hint: "The customer sees the new date at once.", type: "date", min: todayInIndia(), start: order.expectedBy }]} />
              </Fold>
            </div>
          )}
        </Panel>

        {order.quality.length > 0 && (
          <Panel title="Quality checks">
            <ul className="grid gap-4">
              {order.quality.map((q, i) => (
                <li key={i}>
                  <p className="font-medium">{q.passed ? "Passed" : `Sent back to ${orderWords(q.backTo ?? "finishing").label}`}</p>
                  {q.note && <p className="break-words whitespace-pre-line">{q.note}</p>}
                  <p className="text-muted caption">{q.by}{q.at && `, ${formatDay(q.at)}`}{q.checks.length > 0 && `. Found right: ${q.checks.map((c) => qualityChecks[c]).join("; ").toLowerCase()}`}</p>
                </li>
              ))}
            </ul>
          </Panel>
        )}

        {makes && order.make && (
          <Panel title="What to make">
            <Facts rows={order.make.details} />
            <ReferencePictures enquiry={id} count={order.make.pictures} />
            <h3 className="mt-6 mb-3 font-medium">Measurements to cut by</h3>
            {order.make.measured ? <Measured measured={order.make.measured} /> : <Notice>Nobody at AFSAIRA has checked the measurements yet. Do that before cutting.</Notice>}
          </Panel>
        )}

        <Panel title="Staff note">
          <ActionForm action="order.note" fixed={{ order: id }} submit="Save note" fields={[{ name: "note", label: "Only staff see this", rows: 5, start: order.note, maxLength: 2000 }]} />
        </Panel>

        <Panel title="History"><RecordHistory entries={order.activity} began={order.sentAt} /></Panel>

        {makes && stage !== "cancelled" && stage !== "dispatched" && stage !== "delivered" && (
          <Panel title="Cancel">
            <p>The customer sees that the order is cancelled. Money is never given back by itself: refund online payments in Razorpay, and return and record any other payment yourself.</p>
            <div className="mt-4">
              <Fold label="Cancel this order">
                <ActionForm action="order.cancel" fixed={{ order: id }} submit="Cancel the order" fields={[{ name: "reason", label: "Reason, for staff only", rows: 3, maxLength: 500 }]} />
              </Fold>
            </div>
          </Panel>
        )}
      </div>
    </AdminPage>
  );
}
