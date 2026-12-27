import type { Metadata } from "next";
import { AdminPage, Empty, Fold, Measured, More, Row, Rows, Views } from "@/components/admin/ui";
import { wearers } from "@/lib/enquiry/options";
import { listMeasuredAtHome, listMeasurementRecords, listToMeasure } from "@/lib/server/admin/enquiries";
import { requireStaff } from "@/lib/server/admin/staff";
import { formatDay } from "@/lib/server/orders";

export const metadata: Metadata = { title: "Measurements" };

export default async function MeasurementsPage({ searchParams }: PageProps<"/admin/measurements">) {
  await requireStaff("/admin/measurements", "enquiries");
  const { view, after } = await searchParams;
  const home = view === "home";
  const page = typeof after === "string" ? after : undefined;
  const views = <Views label="Show" items={[{ label: "In person", href: "/admin/measurements", on: !home && view !== "records" }, { label: "Measured at home", href: "/admin/measurements?view=home", on: home }, { label: "All records", href: "/admin/measurements?view=records", on: view === "records" }]} />;
  if (view === "records") {
    const { rows, more } = await listMeasurementRecords(page);
    return (
      <AdminPage title="Measurements" lead={<p>One record for each time somebody was measured. A correction adds a new record, so nothing is lost.</p>}>
        {views}
        {rows.length === 0 && <Empty>No measurements have been saved yet.</Empty>}
        <Rows label="Results">
          {rows.map((m) => (
            <Row key={m.id} garment={m.garmentType} href={`/admin/enquiries/${m.enquiryId}`} title={m.name ? `${m.name}, ${m.garment.toLowerCase()}` : m.garment} meta={[m.reference, wearers[m.wearer]]} state={m.byUs ? "By AFSAIRA" : "By the customer"} extra={formatDay(m.at)}>
              <Fold label={`${m.words.length} ${m.words.length === 1 ? "figure" : "figures"}`}><Measured measured={m} /></Fold>
            </Row>
          ))}
        </Rows>
        <More href={more && `/admin/measurements?view=records&after=${more}`} />
      </AdminPage>
    );
  }
  const { rows, more } = home ? await listMeasuredAtHome(page) : { rows: await listToMeasure(), more: null };
  return (
    <AdminPage title="Measurements" lead={<p>Open an enquiry to enter or check its measurements. The customer&apos;s own figures are always kept.</p>}>
      {views}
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
