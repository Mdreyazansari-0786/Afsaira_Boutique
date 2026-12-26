import { Photo } from "@/components/ui/photo";
import type { WebsitePicture } from "@/lib/server/showcase";
import { ActionButton } from "./action-button";
import { ActionForm, type FormField } from "./action-form";
import { Fold } from "./ui";

type Props = {
  kind: "gallery" | "products"; id: string; published: boolean; picture: WebsitePicture; title: string; text: string; fields: FormField[]; values: Record<string, string>;
};

/** One picture on the website, with everything staff can do to it. */
export function ShowcaseItem({ kind, id, published, picture, title, text, fields, values }: Props) {
  return (
    <li>
      <div data-tilt="card" className={`aspect-4/5 overflow-hidden ${published ? "" : "opacity-60"}`}>
        <Photo photo={picture} alt="" fill sizes="(min-width: 64rem) 20rem, 45vw" className="object-cover" />
      </div>
      <h3 className="mt-4 font-serif text-xl break-words">{title}</h3>
      <p className="text-muted text-[0.9375rem] break-words">{text}</p>
      <p className="mt-1 font-medium">{published ? "On the website" : "Hidden"}</p>
      <div className="flex flex-wrap gap-x-5">
        <ActionButton action="showcase.publish" data={{ kind, item: id, published: !published }} label={published ? "Hide" : "Put on the website"} about={title} />
        <ActionButton action="showcase.first" data={{ kind, item: id }} label="Show first" about={title} look="quiet" />
        <ActionButton action="showcase.remove" data={{ kind, item: id }} label="Delete" about={title} look="quiet" sure="The picture is deleted for good." />
      </div>
      <Fold label="Edit">
        <ActionForm key={JSON.stringify(values)} action={kind === "gallery" ? "gallery.edit" : "products.edit"} fixed={{ item: id }} submit="Save" columns="" fields={fields.map((f) => ({ ...f, name: `details.${f.name}`, start: values[f.name] ?? "" }))} />
      </Fold>
    </li>
  );
}
