import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPage, Call, Empty, Facts, Panel, Row, Rows, WhatsApp } from "@/components/admin/ui";
import { getCustomerForStaff } from "@/lib/server/admin/enquiries";
import { requireStaff } from "@/lib/server/admin/staff";
import { formatDay } from "@/lib/server/orders";

export const metadata: Metadata = { title: "Customer" };

export default async function CustomerPage({ params }: PageProps<"/admin/customers/[id]">) {
  const { id } = await params;
  await requireStaff(`/admin/customers/${id}`, "enquiries");
  const customer = await getCustomerForStaff(id);
  if (!customer) notFound();
  return (
    <AdminPage title={customer.name} lead={<p className="text-muted">{customer.guest ? "No account yet" : "Has an account"}</p>}>
      <div className="mt-8 max-w-2xl">
        <Facts rows={[["Mobile", customer.phone && <Call key="call" phone={customer.phone} />], ["Email", customer.email], ["Address", customer.address]]} />
        {customer.phone && <WhatsApp phone={customer.phone} message={`Hello ${customer.name.split(/\s+/)[0]}, this is AFSAIRA.`} />}
      </div>
      <Panel title="Enquiries and orders" className="mt-12">
        {customer.enquiries.length === 0 && <Empty>None yet.</Empty>}
        <Rows>
          {customer.enquiries.map((e) => <Row key={e.id} garment={e.garmentType} href={`/admin/enquiries/${e.id}`} title={e.garment} meta={[e.reference, e.sentAt && formatDay(e.sentAt)]} state={e.label} />)}
        </Rows>
      </Panel>
    </AdminPage>
  );
}
