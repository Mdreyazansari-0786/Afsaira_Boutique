import type { Metadata } from "next";
import { AdminPage, Empty, More, Row, Rows, Views } from "@/components/admin/ui";
import { listMeasuredAtHome, listToMeasure } from "@/lib/server/admin/enquiries";
import { requireStaff } from "@/lib/server/admin/staff";
import { formatDay } from "@/lib/server/orders";

export const metadata: Metadata = { title: "Measurements" };

export default async function MeasurementsPage({ searchParams }: PageProps<"/admin/measurements">) {
  await requireStaff("/admin/measurements", "enquiries");
  const { view, after } = await searchParams;
  const home = view === "home";
  const { rows, more } = home ? await listMeasuredAtHome(typeof after === "string" ? after : undefined) : { rows: await listToMeasure(), more: null };
  return (
    <AdminPage title="Measurements" lead={<p>Open an enquiry to enter or check its measurements. The customer&apos;s own figures are always kept.</p>}>
      <Views label="Show" items={[{ label: "In person", href: "/admin/measurements", on: !home }, { label: "Measured at home", href: "/admin/measurements?view=home", on: home }]} />
      {rows.length === 0 && <Empty>{home ? "Nobody has sent their own measurements yet." : "Nobody has asked to be measured in person."}</Empty>}
      <Rows label="Results">
        {rows.map((e) => (
          <Row
            key={e.id} garment={e.garmentType} href={`/admin/enquiries/${e.id}`} title={`${e.name}, ${e.garment.toLowerCase()}`} meta={[e.reference, e.label]}
            state={e.measuredAt ? (home ? "Checked" : "Measured") : home ? "Not checked yet" : "Not measured yet"} extra={e.measuredAt && formatDay(e.measuredAt)}
          />
        ))}
      </Rows>
      <More href={more && `/admin/measurements?view=home&after=${more}`} />
    </AdminPage>
  );
}
