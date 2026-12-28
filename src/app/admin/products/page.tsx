import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/admin/action-button";
import type { FormField } from "@/components/admin/action-form";
import { PictureUpload } from "@/components/admin/picture-upload";
import { Reorder } from "@/components/admin/reorder";
import { AdminPage, Empty, Fold, Panel, Views } from "@/components/admin/ui";
import { Photo } from "@/components/ui/photo";
import { categories, filedUnder, isCategory } from "@/content/categories";
import { garments } from "@/content/garments";
import { availability, availabilityWords, inCategory, priceNow } from "@/lib/shop/product";
import { requireStaff } from "@/lib/server/admin/staff";
import { formatRupees } from "@/lib/server/orders";
import { listProducts } from "@/lib/server/showcase";

export const metadata: Metadata = { title: "Products" };

const fields: FormField[] = [
  { name: "name", label: "Name", maxLength: 60, wide: true },
  { name: "text", label: "One line for the shop", hint: "Fabric, work and shape in one sentence.", wide: true, maxLength: 200 },
  { name: "category", label: "Category", options: Object.fromEntries(filedUnder.map((id) => [id, categories[id].name])) },
  { name: "garment", label: "Kind of garment", options: Object.fromEntries(Object.entries(garments).map(([id, { name }]) => [id, name])) },
];

export default async function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireStaff("/admin/products", "website");
  const { category: asked } = await searchParams;
  const category = isCategory(asked) ? asked : null;
  const all = await listProducts();
  const items = category ? all.filter((item) => inCategory(item, category)) : all;
  const live = all.filter((item) => item.published).length;
  const used = Object.entries(categories).filter(([id]) => all.some((item) => inCategory(item, id as keyof typeof categories)));
  return (
    <AdminPage title="Products" lead={<p>{live ? `${live} ${live === 1 ? "piece is" : "pieces are"} in the shop. The shop shows them in this order.` : "The shop shows sample photographs until you put your first piece on the website. Samples have no price and cannot be bought."}</p>}>
      <Panel title="Add a product" className="mt-10">
        <Fold label="Start with its best photograph" open={all.length === 0}>
          <PictureUpload kind="products" fields={fields} submit="Add the product" done="Added below and still hidden. Open it to add the price, sizes, stock and more pictures." />
        </Fold>
      </Panel>
      <Panel title="All products" className="mt-14">
        {used.length > 1 && <div className="mb-8 -mt-6"><Views label="Category" items={[{ label: "Everything", href: "/admin/products", on: !category }, ...used.map(([id, { name }]) => ({ label: name, href: `/admin/products?category=${id}`, on: category === id }))]} /></div>}
        {items.length === 0 && <Empty>None yet.</Empty>}
        <ul className="grid gap-x-7 gap-y-12 sm:grid-cols-2 xl:grid-cols-4">
          {items.map((item) => {
            const price = priceNow(item);
            return (
              <li key={item.id}>
                <Link href={`/admin/products/${item.id}`} className="group block">
                  <span data-tilt="card" className={`relative block aspect-4/5 overflow-hidden ${item.published ? "" : "opacity-60"}`}><Photo photo={item.pictures[0]} alt="" fill sizes="(min-width: 80rem) 16rem, 45vw" className="object-cover" /></span>
                  <span className="mt-4 block font-serif text-xl break-words"><span className="stitch-link">{item.name}</span></span>
                </Link>
                <p>{price === null ? "No price yet" : <>{item.salePrice !== null && item.price !== null && <s className="text-muted mr-2">{formatRupees(item.price)}</s>}{formatRupees(price)}</>}</p>
                <p className="text-muted caption">{[item.published ? "On the website" : "Hidden", availabilityWords[availability(item)], item.left > 0 && `${item.left} left`, item.featured && "Featured", item.isNew && "New"].filter(Boolean).join(", ")}</p>
                <ActionButton action="showcase.publish" data={{ kind: "products", item: item.id, published: !item.published }} label={item.published ? "Hide" : "Put on the website"} about={item.name} />
                {!category && <Reorder action="showcase.order" fixed={{ kind: "products" }} ids={all.map((each) => each.id)} id={item.id} about={item.name} />}
              </li>
            );
          })}
        </ul>
      </Panel>
    </AdminPage>
  );
}
