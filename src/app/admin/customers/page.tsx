import type { Metadata } from "next";
import { AdminPage, Empty, More, Row, Rows, Search, Views } from "@/components/admin/ui";
import { listAccounts, listGuests, searchCustomers } from "@/lib/server/admin/enquiries";
import { requireStaff } from "@/lib/server/admin/staff";
import { formatDay } from "@/lib/server/orders";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  await requireStaff("/admin/customers", "enquiries");
  const { view, after, q } = await searchParams;
  const guests = view === "guests";
  const query = typeof q === "string" ? q.trim().slice(0, 120) : "";
  const { rows, more } = query ? { rows: await searchCustomers(query), more: null } : guests ? { rows: await listGuests(), more: null } : await listAccounts(typeof after === "string" ? after : undefined);
  return (
    <AdminPage title="Customers" lead={<p>Everyone who has an account or has asked for an appointment.</p>} aside={<Search action="/admin/customers" value={query} label="Mobile number or email" maxLength={120} />}>
      <Views label="Show" items={[{ label: "With an account", href: "/admin/customers", on: !query && !guests }, { label: "Without an account", href: "/admin/customers?view=guests", on: !query && guests }]} />
      {rows.length === 0 && <Empty>{query ? "Nobody found. Enter a whole 10-digit mobile number or a whole email address." : guests ? "Everyone who sent an enquiry has an account." : "Nobody has created an account yet."}</Empty>}
      <Rows label="Results">
        {rows.map((c) => <Row key={c.id} href={`/admin/customers/${c.id}`} title={c.name} meta={[c.phone, c.email]} state={c.id.startsWith("guest-") ? "No account yet" : ""} extra={c.since && `${c.id.startsWith("guest-") ? "Last wrote" : "Since"} ${formatDay(c.since)}`} />)}
      </Rows>
      <More href={more && `/admin/customers?after=${more}`} />
    </AdminPage>
  );
}
