import type { Metadata } from "next";
import { AdminPage, Empty, More, Panel, Row, Rows } from "@/components/admin/ui";
import { listPayments, ordersAt, orderViews, type OrderRow } from "@/lib/server/admin/orders";
import { requireStaff } from "@/lib/server/admin/staff";
import { formatDay, formatRupees } from "@/lib/server/orders";
import { refundStates, type Money } from "@/lib/server/receipts";
import { paymentsMode } from "@/lib/server/services";

export const metadata: Metadata = { title: "Payments" };

/** Refunds that Razorpay has not finished. A finished one has a line of its own. */
const unfinished = (p: Pick<Money, "refunds">) => p.refunds.filter((r) => r.state !== "processed").map((r) => `Refund of ${formatRupees(r.amount)}: ${refundStates[r.state].toLowerCase()}`);

export default async function PaymentsPage({ searchParams }: PageProps<"/admin/payments">) {
  await requireStaff("/admin/payments", "money");
  const { after } = await searchParams;
  const [{ rows, more }, open] = await Promise.all([listPayments(typeof after === "string" ? after : undefined), ordersAt([...orderViews.open.stages, "delivered"])]);
  const due = open.filter((o) => (o.stage === "awaiting-advance" || o.stage === "ready" || o.stage === "dispatched" || o.stage === "delivered") && o.paid < o.total);
  const toCome = (o: OrderRow) => (o.stage === "awaiting-advance" ? o.advance : o.total) - o.paid;
  const sum = (part: OrderRow[]) => formatRupees(part.reduce((total, o) => total + toCome(o), 0));
  const [advances, balances] = [due.filter((o) => o.stage === "awaiting-advance"), due.filter((o) => o.stage !== "awaiting-advance")];
  return (
    <AdminPage title="Payments" lead={<p>{paymentsMode() === "off" ? "Money you have received and noted here. Online payment is switched off." : `Online payments and refunds appear here by themselves${paymentsMode() === "test" ? ", in test mode: no real money moves" : ""}.`} To record another payment, open the order.</p>}>
      <Panel title="Due now" className="mt-10">
        {due.length === 0 && <p className="text-muted">Nobody owes a payment right now.</p>}
        {due.length > 0 && (
          <dl className="mb-7 flex flex-wrap gap-x-14 gap-y-5">
            {([["Advances", advances], ["Balances", balances]] as const).filter(([, part]) => part.length > 0).map(([label, part]) => (
              <div key={label}>
                <dt className="text-muted">{label}</dt>
                <dd className="font-serif text-3xl">{sum(part)}</dd>
                <dd className="text-muted caption">{part.length} {part.length === 1 ? "order" : "orders"}</dd>
              </div>
            ))}
          </dl>
        )}
        <Rows>
          {due.map((o) => <Row key={o.id} garment={o.garmentType} href={`/admin/orders/${o.id}`} title={`${o.garment} for ${o.name}`} meta={[o.reference, o.label]} state={formatRupees(toCome(o))} extra={o.stage === "awaiting-advance" ? "Advance" : "Balance"} />)}
        </Rows>
      </Panel>
      <Panel title="Recorded" className="mt-14">
        {rows.length === 0 && <Empty>No payment has been recorded yet.</Empty>}
        <Rows>
          {rows.map((p) => (
            <Row
              key={p.id} href={`/admin/orders/${p.order}`} title={`${p.kind === "refund" ? "Refund to" : "From"} ${p.name}`} meta={[p.receipt, p.method, formatDay(p.paidOn), p.note, ...unfinished(p)]}
              state={`${p.kind === "refund" ? "−" : ""}${formatRupees(p.amount)}`} extra={p.voided ? "Crossed out" : `By ${p.by}`}
            />
          ))}
        </Rows>
        <More href={more && `/admin/payments?after=${more}`} />
      </Panel>
    </AdminPage>
  );
}
