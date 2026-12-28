import type { Metadata } from "next";
import { ActionButton } from "@/components/admin/action-button";
import { ActionForm, type FormField } from "@/components/admin/action-form";
import { PictureUpload } from "@/components/admin/picture-upload";
import { Reorder } from "@/components/admin/reorder";
import { SlideshowForm } from "@/components/admin/settings-forms";
import { AdminPage, Empty, Fold, Panel } from "@/components/admin/ui";
import { Photo } from "@/components/ui/photo";
import { galleryItems } from "@/content/gallery";
import { galleryCategories } from "@/content/gallery-occasions";
import { requireStaff } from "@/lib/server/admin/staff";
import { listGallery } from "@/lib/server/showcase";
import { readSettings } from "@/lib/server/site-settings";

export const metadata: Metadata = { title: "Gallery" };

const fields = (caption = "", occasion = ""): FormField[] => [
  { name: "caption", label: "Caption", hint: "Such as: Red lehenga with zari border", wide: true, maxLength: 90, start: caption },
  { name: "occasion", label: "Category", options: { ...galleryCategories }, start: occasion },
];

export default async function GalleryAdminPage() {
  await requireStaff("/admin/gallery", "website");
  const [items, { rotate, seconds }] = await Promise.all([listGallery(), readSettings("gallery")]);
  const samples = Math.max(0, galleryItems.length - items.filter((item) => item.published).length);
  const ids = items.map((item) => item.id);
  return (
    <AdminPage title="Gallery" lead={<p>{samples > 0 ? `Your own pictures come first in the design gallery and on the homepage. ${samples} sample photographs fill the rest, and one goes for each picture you publish.` : "The design gallery shows only your own pictures."}</p>}>
      <div className="mt-10 grid gap-x-16 gap-y-14 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Add a picture"><PictureUpload kind="gallery" fields={fields()} /></Panel>
        <Panel title="Slideshow"><SlideshowForm start={{ rotate, seconds }} /></Panel>
      </div>
      <Panel title="Your pictures" className="mt-14">
        {items.length === 0 && <Empty>None yet. The website shows sample photographs for now.</Empty>}
        <ul className="grid gap-x-7 gap-y-12 sm:grid-cols-2 xl:grid-cols-4">
          {items.map(({ id, published, picture, caption, occasion }) => (
            <li key={id}>
              <div data-tilt="card" className={`relative aspect-4/5 overflow-hidden ${published ? "" : "opacity-60"}`}><Photo photo={picture} alt="" fill sizes="(min-width: 80rem) 16rem, 45vw" className="object-cover" /></div>
              <h3 className="mt-4 font-serif text-xl break-words">{caption}</h3>
              <p className="text-muted caption">{galleryCategories[occasion]}, {published ? "on the website" : "hidden"}</p>
              <div className="flex flex-wrap gap-x-5">
                <ActionButton action="showcase.publish" data={{ kind: "gallery", item: id, published: !published }} label={published ? "Hide" : "Put on the website"} about={caption} />
                <ActionButton action="showcase.first" data={{ kind: "gallery", item: id }} label="Show first" about={caption} look="quiet" />
              </div>
              <Reorder action="showcase.order" fixed={{ kind: "gallery" }} ids={ids} id={id} about={caption} />
              <Fold label="Edit">
                <ActionForm key={caption + occasion} action="gallery.edit" fixed={{ item: id }} submit="Save" columns="" fields={fields(caption, occasion).map((f) => ({ ...f, name: `details.${f.name}` }))} />
              </Fold>
              <ActionButton action="showcase.remove" data={{ kind: "gallery", item: id }} label="Delete" about={caption} look="quiet" sure="The picture is deleted for good." />
            </li>
          ))}
        </ul>
      </Panel>
    </AdminPage>
  );
}
