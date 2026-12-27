import type { Metadata } from "next";
import { ActionForm } from "@/components/admin/action-form";
import { AdminPage, Empty, Fold, More, Row, Rows, Views } from "@/components/admin/ui";
import { listDrafts, listQuotations, quotationViews, usualTerms, type QuotationViewName } from "@/lib/server/admin/enquiries";
import { requireStaff } from "@/lib/server/admin/staff";
import { formatDay, formatRupees } from "@/lib/server/orders";

export const metadata: Metadata = { title: "Quotations" };

export default async function QuotationsPage({ searchParams }: PageProps<"/admin/quotations">) {
  const staff = await requireStaff("/admin/quotations", "enquiries");
  const { view: asked, after } = await searchParams;
  const view: QuotationViewName | "drafts" = asked === "drafts" ? asked : typeof asked === "string" && Object.hasOwn(quotationViews, asked) ? (asked as QuotationViewName) : "all";
  const [{ rows, more }, drafts, usual] = await Promise.all([
    view === "drafts" ? { rows: [], more: null } : listQuotations(view, typeof after === "string" ? after : undefined), view === "drafts" ? listDrafts() : [], usualTerms(),
  ]);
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
      <Views label="Show" items={[...Object.entries(quotationViews).map(([id, { label }]) => ({ label, href: `/admin/quotations?view=${id}`, on: id === view })), { label: "Drafts", href: "/admin/quotations?view=drafts", on: view === "drafts" }]} />
      {rows.length + drafts.length === 0 && <Empty>{view === "drafts" ? "No draft is saved. You can save one while you write a quotation." : view === "all" ? "No quotation has been sent yet." : "Nothing here right now."}</Empty>}
      <Rows label="Results">
        {drafts.map((d) => <Row key={d.id} garment={d.garmentType} href={`/admin/enquiries/${d.id}`} title={`${d.garment} for ${d.name}`} meta={[d.reference, d.label]} state="Draft" extra={d.draft?.at && `${d.draft.by}, ${formatDay(d.draft.at)}`} />)}
        {rows.map((q) => (
          <Row
            key={q.id} garment={q.garmentType} href={`/admin/enquiries/${q.id}`} title={`${formatRupees(q.total)} for ${q.name}`} meta={[q.garment, q.reference, `quotation ${q.number}`]}
            state={q.label} urgent={q.expired && "Past its last day"} extra={q.status === "quoted" && !q.expired && `Held until ${formatDay(q.validUntil)}`}
          />
        ))}
      </Rows>
      <More href={more && `/admin/quotations?view=${view}&after=${more}`} />
    </AdminPage>
  );
}
