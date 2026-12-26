import type { Metadata } from "next";
import type { FormField } from "@/components/admin/action-form";
import { ShowcaseItem } from "@/components/admin/showcase-item";
import { ShowcaseUpload } from "@/components/admin/showcase-upload";
import { AdminPage, Empty, Panel } from "@/components/admin/ui";
import { galleryItems } from "@/content/gallery";
import { occasions } from "@/content/gallery-occasions";
import { requireStaff } from "@/lib/server/admin/staff";
import { listGallery } from "@/lib/server/showcase";

export const metadata: Metadata = { title: "Gallery" };

const fields: FormField[] = [
  { name: "caption", label: "Caption", hint: "Such as: Red lehenga with zari border", wide: true, maxLength: 90 },
  { name: "occasion", label: "Occasion", options: Object.fromEntries(occasions.map((o) => [o, o])) },
];

export default async function GalleryAdminPage() {
  await requireStaff("/admin/gallery", "website");
  const items = await listGallery();
  const own = items.filter((item) => item.published).length;
  const samples = Math.max(0, galleryItems.length - own);
  return (
    <AdminPage title="Gallery" lead={<p>{samples > 0 ? `Your own pictures come first in the design gallery and on the homepage. ${samples} sample photographs fill the rest, and one goes for each picture you publish.` : "The design gallery shows only your own pictures."}</p>}>
      <Panel title="Add a picture" className="mt-10"><ShowcaseUpload kind="gallery" fields={fields} /></Panel>
      <Panel title="Your pictures" className="mt-14">
        {items.length === 0 && <Empty>None yet. The website shows sample photographs for now.</Empty>}
        <ul className="grid gap-x-7 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => <ShowcaseItem key={item.id} kind="gallery" {...item} title={item.caption} text={item.occasion} fields={fields} values={{ caption: item.caption, occasion: item.occasion }} />)}
        </ul>
      </Panel>
    </AdminPage>
  );
}
