import type { Metadata } from "next";
import { AdminPage, Empty, More, Row, Rows, Views } from "@/components/admin/ui";
import { listAccounts, listGuests } from "@/lib/server/admin/enquiries";
import { requireStaff } from "@/lib/server/admin/staff";
import { formatDay } from "@/lib/server/orders";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  await requireStaff("/admin/customers", "enquiries");
  const { view, after } = await searchParams;
  const guests = view === "guests";
  const { rows, more } = guests ? { rows: await listGuests(), more: null } : await listAccounts(typeof after === "string" ? after : undefined);
  return (
    <AdminPage title="Customers" lead={<p>To find someone by mobile number, search under Enquiries.</p>}>
      <Views label="Show" items={[{ label: "With an account", href: "/admin/customers", on: !guests }, { label: "Without an account", href: "/admin/customers?view=guests", on: guests }]} />
      {rows.length === 0 && <Empty>{guests ? "Everyone who sent an enquiry has an account." : "Nobody has created an account yet."}</Empty>}
      <Rows label="Results">
        {rows.map((c) => <Row key={c.id} href={`/admin/customers/${c.id}`} title={c.name} meta={[c.phone, c.email]} state="" extra={c.since && `${guests ? "Last wrote" : "Since"} ${formatDay(c.since)}`} />)}
      </Rows>
      <More href={more && `/admin/customers?after=${more}`} />
    </AdminPage>
  );
}
