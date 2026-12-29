import type { Metadata } from "next";
import { AdminPage, Empty, More, Row, Rows, Search, Views } from "@/components/admin/ui";
import { listOrders, searchOrders } from "@/lib/api/admin";
import { requireStaff } from "@/lib/api/session";
import { orderViews, type OrderViewName } from "@/shared/admin/views";
import { formatDay, formatRupees } from "@/shared/format";

export const metadata: Metadata = { title: "Orders" };

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireStaff("/admin/orders", ["orders", "money"]);
  const { view: asked, after, q } = await searchParams;
  const view: OrderViewName = typeof asked === "string" && Object.hasOwn(orderViews, asked) ? (asked as OrderViewName) : "open";
  const query = typeof q === "string" ? q.trim() : "";
  const { rows, more } = query ? { rows: await searchOrders(query), more: null } : await listOrders(view, typeof after === "string" ? after : undefined);
  return (
    <AdminPage title="Orders" lead={<p>Shop orders, and outfits whose quotation a customer has approved.</p>} aside={<Search action="/admin/orders" value={query} />}>
      <Views label="Show" items={Object.entries(orderViews).map(([id, { label }]) => ({ label, href: `/admin/orders?view=${id}`, on: !query && id === view }))} />
      {rows.length === 0 && <Empty>{query ? "Nothing found. Enter a whole reference, such as AF-2K7MNPQ, or a 10-digit mobile number." : "No orders here."}</Empty>}
      <Rows label="Results">
        {rows.map((o) => (
          <Row
            key={o.id} garment={o.garmentType} href={`/admin/orders/${o.id}`} title={`${o.garment} for ${o.name}`} meta={[o.shop ? "Shop" : "Custom stitching", o.reference, o.city, o.expectedBy && `due ${formatDay(o.expectedBy)}`]}
            state={o.label} urgent={o.late && "Past its date"} extra={o.stage !== "cancelled" && (o.payBy === "cod" && o.paid < o.total ? `${formatRupees(o.total - o.paid)} in cash at the door` : o.paid >= o.total ? "Paid in full" : `${formatRupees(o.total - o.paid)} left to pay`)}
          />
        ))}
      </Rows>
      <More href={more && `/admin/orders?view=${view}&after=${more}`} />
    </AdminPage>
  );
}
