import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/admin/action-button";
import { AdminPage, Call, Empty, Facts, History, Panel, Row, Rows, WhatsApp } from "@/components/admin/ui";
import { getCustomerForStaff } from "@/lib/server/admin/enquiries";
import { may, requireStaff } from "@/lib/server/admin/staff";
import { formatDay, formatRupees } from "@/lib/server/orders";

export const metadata: Metadata = { title: "Customer" };

export default async function CustomerPage({ params }: PageProps<"/admin/customers/[id]">) {
  const { id } = await params;
  const staff = await requireStaff(`/admin/customers/${id}`, "enquiries");
  const customer = await getCustomerForStaff(id);
  if (!customer) notFound();
  const orders = may(staff, ["orders", "money"]);
  return (
    <AdminPage title={customer.name} lead={<p className="text-muted">{customer.guest ? "No account yet" : "Has an account"}</p>}>
      <div className="mt-8 max-w-2xl">
        <Facts rows={[["Mobile", customer.phone && <Call key="call" phone={customer.phone} />], ["Email", customer.email], ["Address", customer.address]]} />
        {customer.phone && <WhatsApp phone={customer.phone} message={`Hello ${customer.name.split(/\s+/)[0]}, this is AFSAIRA.`} />}
      </div>
      <Panel title="Custom stitching" className="mt-12">
        {customer.enquiries.length === 0 && <Empty>None yet.</Empty>}
        <Rows>
          {customer.enquiries.map((e) => <Row key={e.id} garment={e.garmentType} href={e.hasOrder && orders ? `/admin/orders/${e.id}` : `/admin/enquiries/${e.id}`} title={e.garment} meta={[e.reference, e.sentAt && formatDay(e.sentAt)]} state={e.label} />)}
        </Rows>
      </Panel>
      {customer.bought.length > 0 && orders && (
        <Panel title="Bought in the shop" className="mt-14">
          <Rows>{customer.bought.map((o) => <Row key={o.id} href={`/admin/orders/${o.id}`} title={o.name} meta={[o.reference, o.placedAt && formatDay(o.placedAt)]} state={o.label} extra={formatRupees(o.total)} />)}</Rows>
        </Panel>
      )}
      <div className="mt-14 grid gap-x-14 gap-y-14 xl:grid-cols-2">
        <Panel title="Appointments">
          {customer.visits.length === 0 && <p className="text-muted">None yet.</p>}
          <ul className="grid gap-3">
            {customer.visits.map((v) => {
              const at = v.confirmed ?? v.asked;
              return <li key={v.id}>{v.kind}, {formatDay(at.date)}<span className="text-muted caption block">{[v.label, at.time, v.confirmed?.place].filter(Boolean).join(", ")}</span></li>;
            })}
          </ul>
        </Panel>
        {customer.activity.length > 0 && <Panel title="History"><History entries={customer.activity} links /></Panel>}
        {may(staff, "owner") && (
          <Panel title="If they ask you to delete their information">
            {customer.guest ? (
              <p>Open each request above. The owner can delete it there.</p>
            ) : (
              <ActionButton
                action="privacy.close" data={{ customer: id }} label="Close this account" then="/admin/customers"
                sure="Their account, appointments, pictures, stitching requests and any measurements kept from before are deleted for good. Finished orders and payments stay for your accounts, with the name and address on them."
              />
            )}
          </Panel>
        )}
      </div>
    </AdminPage>
  );
}
