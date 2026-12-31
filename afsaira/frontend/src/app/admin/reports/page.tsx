import type { Metadata } from "next";
import { Notice } from "@/components/ui/notice";
import { AdminPage, Empty, Panel, Views } from "@/components/admin/ui";
import { apiUrl } from "@/lib/api/address";
import { report } from "@/lib/api/admin";
import { requireStaff } from "@/lib/api/session";
import { formatRupees } from "@/shared/format";

export const metadata: Metadata = { title: "Reports" };

const ranges = { 3: "3 months", 6: "6 months", 12: "12 months" } as const;
const monthName = (key: string) => new Date(`${key}-15T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });

/** A table whose figures are also drawn as bars, so it reads the same with or without the picture. */
function Bars({ caption, head, rows }: { caption: string; head: string; rows: { name: string; value: number; words: string }[] }) {
  const most = Math.max(...rows.map((r) => r.value), 1);
  return (
    <table className="w-full">
      <caption className="admin-heading mb-4 text-left font-serif">{caption}</caption>
      <thead className="sr-only"><tr><th scope="col">{head}</th><th scope="col">Figure</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.name}>
            <th scope="row" className="text-muted w-28 py-1.5 pr-4 text-left font-normal whitespace-nowrap">{r.name}</th>
            <td className="py-1.5">
              <span className="flex items-center gap-3">
                <span className="grow">{r.value > 0 && <span className="bar" style={{ "--share": r.value / most } as React.CSSProperties} />}</span>
                <span className="w-24 shrink-0 text-right tabular-nums">{r.words}</span>
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default async function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  await requireStaff("/admin/reports", "money");
  const asked = Number((await searchParams).months);
  const months = asked === 3 || asked === 12 ? asked : 6;
  const r = await report(months);
  const by = (pick: (m: (typeof r.months)[number]) => number, words = (n: number) => String(n)) => r.months.map((m) => ({ name: monthName(m.key), value: pick(m), words: words(pick(m)) }));
  const headline = [
    ["Received", formatRupees(r.received), "After refunds"],
    ["Orders", String(r.orders), `Worth ${formatRupees(r.value)}${r.cancelled ? `. ${r.cancelled} cancelled, not counted` : ""}`],
    ["Delivered", String(r.delivered), r.averageDays === null ? "None of these orders has arrived yet" : `On average ${r.averageDays} ${r.averageDays === 1 ? "day" : "days"} after approval`],
    ["Enquiries", String(r.enquiries), r.enquiries ? `${r.approved} approved so far` : "None in this time"],
  ];
  return (
    <AdminPage title="Reports" lead={<p>Counted from your own records, including this month so far.</p>}>
      <Views label="Time" items={Object.entries(ranges).map(([n, label]) => ({ label, href: `/admin/reports?months=${n}`, on: Number(n) === months }))} />
      {r.partial && <Notice className="mt-6">There are more records than one report can count, so these figures are too low. Choose a shorter time.</Notice>}
      <dl className="admin-sheet mt-8 grid gap-x-10 gap-y-7 sm:grid-cols-2 xl:grid-cols-4">
        {headline.map(([label, value, text]) => (
          <div key={label}>
            <dt className="text-muted">{label}</dt>
            <dd className="admin-number text-4xl">{value}</dd>
            <dd className="text-muted caption">{text}</dd>
          </div>
        ))}
      </dl>
      <div className="admin-sheet mt-6 grid gap-x-14 gap-y-12 xl:grid-cols-2">
        <Bars caption="Money received" head="Month" rows={by((m) => m.received, formatRupees)} />
        <Bars caption="Value of orders" head="Month" rows={by((m) => m.value, formatRupees)} />
        <Bars caption="Enquiries" head="Month" rows={by((m) => m.enquiries)} />
        {r.garments.length > 0 ? <Bars caption="What people ask for" head="Garment" rows={r.garments.map((g) => ({ name: g.name, value: g.count, words: String(g.count) }))} /> : <Empty>No enquiries in this time.</Empty>}
      </div>
      <Panel title="For your accountant" className="mt-6">
        <p>All payments from these months as a file for Excel or Google Sheets. It has customers&apos; names in it, so keep it safe.</p>
        <p className="mt-2"><a href={apiUrl(`/admin/payments.csv?since=${r.months[0]?.key}-01`)} download className="stitch-link font-medium" data-on="">Download payments</a></p>
      </Panel>
    </AdminPage>
  );
}
