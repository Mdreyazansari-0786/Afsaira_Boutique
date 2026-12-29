import Link from "next/link";
import type { Money } from "@/lib/api/contract";
import { formatDay, formatRupees } from "@/shared/format";
import type { RefundState } from "@/shared/orders/refunds";

const parts = { advance: "Advance", balance: "Balance" } as const;
/** A finished refund has a line of its own, so only the others are explained here. */
const waiting: Record<Exclude<RefundState, "processed">, string> = {
  pending: "is on its way back to you. Your bank may take a few days.",
  failed: "did not go through. We are arranging it and will contact you.",
};

/** What has been received and given back, each with its receipt. */
export function PaymentsList({ enquiry, payments }: { enquiry: string; payments: Money[] }) {
  if (payments.length === 0) return null;
  return (
    <div className="mt-12 max-w-2xl">
      <h3 className="display-3">Payments</h3>
      <ul className="mt-4">
        {payments.map((p) => (
          <li key={p.id} className="border-line grid grid-cols-[1fr_auto] gap-x-6 border-t py-3">
            <p className="font-medium">{p.kind === "refund" ? `Refund of ${formatRupees(p.amount)}` : `${formatRupees(p.amount)} received`}{p.part && <span className="text-muted font-normal">, {parts[p.part].toLowerCase()}</span>}</p>
            <Link href={`/account/enquiries/${enquiry}/receipts/${p.id}`} className="stitch-link row-span-2 self-center font-medium" data-on="">{p.kind === "refund" ? "Refund note" : "Receipt"}<span className="sr-only"> {p.receipt}</span></Link>
            <p className="text-muted caption">{formatDay(p.paidOn)}. {p.how}.{p.test && " Test only, no real money moved."}</p>
            {p.refunds.map((r) => r.state !== "processed" && <p key={r.id} className={`col-span-2 mt-1 ${r.state === "failed" ? "text-problem" : ""}`}>A refund of {formatRupees(r.amount)} {waiting[r.state]}</p>)}
          </li>
        ))}
      </ul>
    </div>
  );
}
