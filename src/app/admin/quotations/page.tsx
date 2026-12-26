import type { Metadata } from "next";
import { ActionForm } from "@/components/admin/action-form";
import { AdminPage, Empty, Fold, More, Row, Rows } from "@/components/admin/ui";
import { listQuotations, usualTerms } from "@/lib/server/admin/enquiries";
import { requireStaff } from "@/lib/server/admin/staff";
import { formatDay, formatRupees } from "@/lib/server/orders";

export const metadata: Metadata = { title: "Quotations" };

export default async function QuotationsPage({ searchParams }: PageProps<"/admin/quotations">) {
  const staff = await requireStaff("/admin/quotations", "enquiries");
  const { after } = await searchParams;
  const [{ rows, more }, usual] = await Promise.all([listQuotations(typeof after === "string" ? after : undefined), usualTerms()]);
  return (
    <AdminPage title="Quotations" lead={<p>The latest quotation for each enquiry. To write one, open the enquiry.</p>}>
      {staff.role === "owner" && (
        <div className="mt-8 max-w-2xl">
          <Fold label={`Usual terms: ${usual.advancePercent === null ? "no usual advance" : `${usual.advancePercent}% advance`}, price held ${usual.validDays} days`}>
            <ActionForm
              key={`${usual.advancePercent}-${usual.validDays}`} action="quotation.usual" submit="Save usual terms"
              fields={[
                { name: "advancePercent", label: "Usual advance", hint: "Offered as a shortcut. Leave empty to decide each time.", optional: true, type: "number", suffix: "%", start: usual.advancePercent === null ? "" : String(usual.advancePercent), maxLength: 3 },
                { name: "validDays", label: "Price held for", hint: "Can be changed in each quotation.", type: "number", suffix: "days", start: String(usual.validDays), maxLength: 2 },
              ]}
            />
          </Fold>
        </div>
      )}
      {rows.length === 0 && <Empty>No quotation has been sent yet.</Empty>}
      <Rows label="Results">
        {rows.map((q) => (
          <Row
            key={q.id} garment={q.garmentType} href={`/admin/enquiries/${q.id}`} title={`${formatRupees(q.total)} for ${q.name}`} meta={[q.garment, q.reference, `quotation ${q.number}`]}
            state={q.status === "quoted" ? "With the customer" : q.label} urgent={q.expired && "Past its last day"} extra={q.status === "quoted" && !q.expired && `Held until ${formatDay(q.validUntil)}`}
          />
        ))}
      </Rows>
      <More href={more && `/admin/quotations?after=${more}`} />
    </AdminPage>
  );
}
