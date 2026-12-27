import { Notice } from "@/components/ui/notice";
import type { readParcel } from "@/lib/server/parcels";
import { formatDay, formatRupees } from "@/lib/server/orders";
import { ActionButton } from "./action-button";
import { ActionForm } from "./action-form";
import { Facts, Fold } from "./ui";

type Parcel = ReturnType<typeof readParcel>;

/** Compare couriers, book one, and follow the parcel. */
export function CourierPanel({ order, total, parcel, ready }: { order: string; total: number; parcel: Parcel; ready?: boolean }) {
  const problem = parcel?.problem && <Notice className="mb-6 max-w-[62ch] break-words">{parcel.problem}</Notice>;

  if (parcel?.state === "booked") {
    return (
      <div>
        {problem}
        <Facts
          rows={[
            ["Courier", parcel.courier?.name], ["Price", parcel.courier && formatRupees(parcel.courier.rate)],
            ["Tracking", parcel.link && <a key="track" href={parcel.link} target="_blank" rel="noreferrer" className="stitch-link" data-on="">{parcel.awb}<span className="sr-only"> (opens in a new tab)</span></a>],
            ["News", parcel.status ?? "None yet"], ["Pickup", parcel.pickup && (/^\d/.test(parcel.pickup) ? formatDay(parcel.pickup) : "Asked for")],
          ]}
        />
        <div className="mt-4 flex flex-wrap items-center gap-x-7">
          {ready && <a href={`/api/admin/labels/${order}`} target="_blank" rel="noreferrer" className="btn btn-small">Open the label<span className="sr-only"> (opens in a new tab)</span></a>}
          {ready && !parcel.pickup && <ActionButton action="parcel.pickup" data={{ order }} label="Ask for the pickup" />}
          <ActionButton action="parcel.check" data={{ order }} label="Check for news" />
          {ready && <ActionButton action="parcel.cancel" data={{ order }} label="Cancel this courier" look="quiet" sure="Only possible until the courier has collected the parcel. Shiprocket decides about the refund to your wallet." />}
        </div>
        {ready && <p className="text-muted mt-4 max-w-[60ch]">Print the label and put it on the parcel. The order moves to &ldquo;On its way&rdquo; by itself once the courier has collected it.</p>}
      </div>
    );
  }

  const size = parcel?.size;
  const form = (
    <ActionForm
      action="parcel.quote" fixed={{ order, ...(total < 50_000 && { ewaybill: "" }) }} submit="Compare couriers" columns="sm:grid-cols-2 lg:grid-cols-4"
      fields={[
        { name: "weight", label: "Weight in kg", hint: "Packed", type: "number", start: size ? String(size.weight) : "", maxLength: 6 },
        { name: "length", label: "Length in cm", type: "number", start: size ? String(size.length) : "", maxLength: 6 },
        { name: "breadth", label: "Width in cm", type: "number", start: size ? String(size.breadth) : "", maxLength: 6 },
        { name: "height", label: "Height in cm", type: "number", start: size ? String(size.height) : "", maxLength: 6 },
        ...(total >= 50_000 ? [{ name: "ewaybill", label: "E-way bill number", hint: "Needed from ₹50,000", start: parcel?.ewaybill ?? "", maxLength: 14 }] : []),
      ]}
    />
  );
  const options = parcel && parcel.state !== "cancelled" && parcel.fresh ? parcel.options : [];
  if (options.length === 0) return <div>{problem}<p className="text-muted mb-5">Weigh and measure the packed parcel. Asking for prices books nothing.</p>{form}</div>;
  return (
    <div>
      {problem}
      <ul className="admin-rows max-w-3xl">
        {options.map((o) => (
          <li key={o.id}>
            <div className="min-w-0 grow">
              <p className="font-serif text-xl">{o.name}</p>
              <p className="text-muted caption">{o.arrives ? `Expected by ${o.arrives}` : "No delivery date given"}</p>
            </div>
            <div className="grid shrink-0 justify-items-end text-right">
              <p className="font-medium">{formatRupees(o.rate)}</p>
              <ActionButton action="parcel.book" data={{ order, courier: o.id, rate: o.rate }} label="Book" about={o.name} sure={`${formatRupees(o.rate)} is taken from your Shiprocket wallet.`} />
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4"><Fold label="Change the size and ask again">{form}</Fold></div>
    </div>
  );
}
