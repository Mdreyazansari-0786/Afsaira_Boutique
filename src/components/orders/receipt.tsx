import Image from "next/image";
import logo from "@/assets/logo.webp";
import { PrintButton } from "@/components/orders/print-button";
import { site } from "@/config/site";
import type { Receipt as Data } from "@/lib/server/receipts";
import { formatDay, formatRupees } from "@/lib/server/orders";

const parts = { advance: "Advance", balance: "Balance" } as const;

/** One payment or refund on paper, cut with pinking shears. Printing the page prints only this. */
export function Receipt({ receipt: r }: { receipt: Data }) {
  const refund = r.kind === "refund";
  const { phone, email, address } = site.contact;
  const contact = [address, phone, email].filter(Boolean).join(", ");
  const rows: [string, React.ReactNode][] = [
    [refund ? "Refund no." : "Receipt no.", r.receipt],
    ["Date", formatDay(r.paidOn)],
    [refund ? "Paid back to" : "Received from", r.name],
    ["Order", r.reference],
    ["For", r.part && parts[r.part]],
    ["Payment", r.of],
    ["How", r.how],
    ["Razorpay no.", r.trace],
  ];
  return (
    <div>
      <article className="receipt" aria-labelledby="receipt-title">
        <div className="receipt-paper">
          <Image src={logo} alt={site.fullName} sizes="150px" loading="eager" className="mx-auto w-36" />
          <h1 id="receipt-title" className="mt-5 text-center font-serif text-3xl">{refund ? "Refund note" : "Payment receipt"}</h1>
          {r.test && <p className="text-problem mt-4 text-center font-medium">Test only. No real money moved.</p>}
          {r.voided && <p className="text-problem mt-4 text-center font-medium">Crossed out. This payment does not count.</p>}
          <p className="border-line mt-6 border-y border-dashed py-5 text-center font-serif text-5xl tabular-nums">{formatRupees(r.amount)}</p>
          <dl className="mt-6 grid grid-cols-[minmax(6rem,1fr)_minmax(0,auto)] gap-x-4 gap-y-2.5">
            {rows.filter(([, value]) => value).map(([label, value]) => (
              <div key={label} className="contents"><dt className="text-muted">{label}</dt><dd className="min-w-0 text-right break-words">{value}</dd></div>
            ))}
          </dl>
          {!refund && <p className="border-line mt-6 flex justify-between gap-6 border-t border-dashed pt-5"><span className="text-muted">Price of the whole order</span><span>{formatRupees(r.total)}</span></p>}
          <p className="text-muted mt-6 caption">
            {refund ? "Your bank may take a few days to show the money." : "This confirms a payment. It is not a tax invoice."}{contact && ` ${site.fullName}, ${contact}.`}
          </p>
        </div>
      </article>
      <PrintButton />
    </div>
  );
}
