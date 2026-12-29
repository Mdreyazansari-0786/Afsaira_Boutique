import type { Metadata } from "next";
import { AdminPage, Empty, More, Row, Rows, Search, Views } from "@/components/admin/ui";
import { listEnquiriesForStaff, searchEnquiries } from "@/lib/api/admin";
import { requireStaff } from "@/lib/api/session";
import { enquiryViews, type EnquiryViewName } from "@/shared/admin/views";
import { formatDay } from "@/shared/format";

export const metadata: Metadata = { title: "Stitching requests" };

export default async function EnquiriesPage({ searchParams }: PageProps<"/admin/enquiries">) {
  await requireStaff("/admin/enquiries", "enquiries");
  const { view: asked, after, q } = await searchParams;
  const view: EnquiryViewName = typeof asked === "string" && Object.hasOwn(enquiryViews, asked) ? (asked as EnquiryViewName) : "todo";
  const query = typeof q === "string" ? q.trim() : "";
  const { rows, more } = query ? { rows: await searchEnquiries(query), more: null } : await listEnquiriesForStaff(view, typeof after === "string" ? after : undefined);
  return (
    <AdminPage title="Stitching requests" lead={<p>Everything customers have asked AFSAIRA to stitch, with their design and their quotation.</p>} aside={<Search action="/admin/enquiries" value={query} />}>
      <Views label="Show" items={Object.entries(enquiryViews).map(([id, { label }]) => ({ label, href: `/admin/enquiries?view=${id}`, on: !query && id === view }))} />
      {rows.length === 0 && <Empty>{query ? "Nothing found. Enter a whole reference, such as AF-2K7MNPQ, or a 10-digit mobile number." : view === "todo" ? "Every request has been answered." : "Nothing here yet."}</Empty>}
      <Rows label="Results">
        {rows.map((e) => (
          <Row
            key={e.id} garment={e.garmentType} href={`/admin/enquiries/${e.id}`} title={`${e.garment} for ${e.name}`}
            meta={[e.reference, e.city, e.sentAt && `sent ${formatDay(e.sentAt)}`]} state={e.label} urgent={e.answered && "They answered your question"} extra={e.draft ? "Draft saved" : e.neededBy && `Needed by ${formatDay(e.neededBy)}`}
          />
        ))}
      </Rows>
      <More href={more && `/admin/enquiries?view=${view}&after=${more}`} />
    </AdminPage>
  );
}
