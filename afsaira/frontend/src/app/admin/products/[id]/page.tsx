import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/admin/action-button";
import { ActionForm, type FormField } from "@/components/admin/action-form";
import { PictureUpload } from "@/components/admin/picture-upload";
import { ProductForm } from "@/components/admin/product-form";
import { Reorder } from "@/components/admin/reorder";
import { StockForm } from "@/components/admin/stock-form";
import { AdminPage, Fold, Panel } from "@/components/admin/ui";
import { NEW_ARRIVALS } from "@/shared/content/categories";
import { Photo } from "@/components/ui/photo";
import { availability, availabilityWords, variantKey, views } from "@/shared/shop/product";
import { getProductForStaff, listCategories } from "@/lib/api/admin";
import { requireStaff } from "@/lib/api/session";

export const metadata: Metadata = { title: "Product" };

const text = (value: number | null) => (value === null ? "" : String(value));

export default async function ProductPage({ params }: PageProps<"/admin/products/[id]">) {
  const { id } = await params;
  await requireStaff(`/admin/products/${id}`, "website");
  const [item, list] = await Promise.all([getProductForStaff(id), listCategories()]);
  if (!item) notFound();
  const choices = list.filter((one) => one.id !== NEW_ARRIVALS).map((one) => ({ value: one.id, label: one.name }));
  const { name, text: line, description, fabric, care, categories, garment, price, salePrice, sizes, colours, featured, isNew, pictures, pictureIds } = item;
  const words = (view: string, colour: string | null, alt: string): FormField[] => [
    { name: "view", label: "What it shows", options: { ...views }, start: view },
    ...(colours.length ? [{ name: "colour", label: "Colour", options: { "": "Every colour", ...Object.fromEntries(colours.map((c) => [c.id, c.name])) }, start: colour ?? "" }] : []),
    { name: "alt", label: "Describe it for people who cannot see it", optional: true, wide: true, maxLength: 120, start: alt },
  ];
  const stock = sizes.flatMap((size) => (colours.length ? colours : [null]).map((colour) => {
    const key = variantKey(size, colour?.id ?? null);
    return { key, size, colour: colour?.name ?? null, count: item.stock[key] ?? 0 };
  }));

  return (
    <AdminPage
      title={name}
      lead={
        <>
          <p><strong className="font-medium">{item.published ? "On the website" : "Hidden"}</strong>, {availabilityWords[availability(item)].toLowerCase()}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-6">
            <ActionButton action="showcase.publish" data={{ kind: "products", item: id, published: !item.published }} label={item.published ? "Hide from the website" : "Put on the website"} look={item.published ? "link" : "button"} />
            {item.published && <Link href={`/product/${item.slug}`} className="stitch-link font-medium" data-on="">See it in the shop</Link>}
            <Link href="/admin/products" className="stitch-link" data-on="">All products</Link>
          </div>
        </>
      }
    >
      <Panel title="Pictures" className="mt-12">
        <p className="text-muted mb-6 max-w-[62ch]">The first picture stands in every list, and the second appears when somebody points at it. Add the front, the back and a detail.</p>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 xl:grid-cols-5">
          {pictures.map((picture, i) => {
            const key = pictureIds[i] as string;
            const about = `picture ${i + 1}, ${views[picture.view].toLowerCase()}`;
            const start = words(picture.view, picture.colour, picture.alt ?? "");
            return (
              <li key={key}>
                <div className="relative aspect-4/5 overflow-hidden"><Photo photo={picture} alt="" fill sizes="(min-width: 80rem) 14rem, 45vw" className="object-cover" /></div>
                <p className="mt-3 font-medium">{views[picture.view]}</p>
                {picture.colour && <p className="text-muted caption">{colours.find((c) => c.id === picture.colour)?.name}</p>}
                <Reorder action="picture.order" fixed={{ item: id }} ids={pictureIds} id={key} about={about} />
                <Fold label="Edit">
                  <ActionForm key={JSON.stringify(start)} action="picture.edit" fixed={{ item: id, picture: key, ...(!colours.length && { colour: "" }) }} fields={start} submit="Save" columns="" />
                </Fold>
                <ActionButton action="picture.remove" data={{ item: id, picture: key }} label="Delete" about={about} look="quiet" sure="The picture is deleted for good." />
              </li>
            );
          })}
        </ul>
        <div className="mt-10">
          <Fold label="Add another picture">
            <PictureUpload key={colours.map((c) => c.id).join()} kind="picture" product={id} fields={words("back", null, "")} submit="Add the picture" done="Added above." />
          </Fold>
        </div>
      </Panel>

      <div className="mt-16 grid gap-x-16 gap-y-16 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="Details">
          <ProductForm item={id} categories={choices} start={{ name, text: line, description: description ?? "", fabric: fabric ?? "", care: care ?? "", categories: categories.filter((c) => c !== NEW_ARRIVALS), garment, price: text(price), salePrice: text(salePrice), sizes, colours: colours.map(({ name: colour, swatch }) => ({ name: colour, swatch })), featured, isNew }} />
        </Panel>
        <div className="grid content-start gap-16">
          <Panel title="Stock">
            {stock.length === 0 ? <p className="max-w-[48ch]">Choose the sizes and save the details first. Then you can say how many pieces of each you have.</p> : (
              <>
                <p className="text-muted mb-5 max-w-[48ch]">Only pieces that are really there. Each order takes its pieces away by itself.</p>
                <StockForm key={stock.map((row) => row.key).join()} item={id} rows={stock} />
              </>
            )}
          </Panel>
          <Panel title="Delete">
            <ActionButton action={{ method: "DELETE", path: `/products/${id}` }} data={{}} label="Delete this product" then="/admin/products" sure="The product, its stock and all its pictures are deleted for good. Orders that hold it keep its name and price." />
          </Panel>
        </div>
      </div>
    </AdminPage>
  );
}
