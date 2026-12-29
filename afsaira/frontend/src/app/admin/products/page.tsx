import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/admin/action-button";
import { Reorder } from "@/components/admin/reorder";
import { AdminPage, Empty, Panel, Views } from "@/components/admin/ui";
import { Photo } from "@/components/ui/photo";
import { ButtonLink } from "@/components/ui/button";
import { availability, availabilityWords, inCategory, priceNow } from "@/shared/shop/product";
import { listCategories, listProducts } from "@/lib/api/admin";
import { requireStaff } from "@/lib/api/session";
import { formatRupees } from "@/shared/format";

export const metadata: Metadata = { title: "Products" };

export default async function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireStaff("/admin/products", "website");
  const { category: asked } = await searchParams;
  const [all, categories] = await Promise.all([listProducts(), listCategories()]);
  const category = categories.find(({ id }) => id === asked)?.id ?? null;
  const items = category ? all.filter((item) => inCategory(item, category)) : all;
  const live = all.filter((item) => item.published).length;
  const used = categories.filter(({ id }) => all.some((item) => inCategory(item, id)));
  return (
    <AdminPage title="Products" lead={<p>{live ? `${live} ${live === 1 ? "piece is" : "pieces are"} in the shop. The shop shows them in this order.` : "The shop shows sample photographs until you put your first piece on the website. Samples have no price and cannot be bought."}</p>}>
      <ButtonLink href="/admin/products/new" size="small" className="mt-8">Add a product</ButtonLink>
      <Panel title="All products" className="mt-14">
        {used.length > 1 && <div className="mb-8 -mt-6"><Views label="Category" items={[{ label: "Everything", href: "/admin/products", on: !category }, ...used.map(({ id, name }) => ({ label: name, href: `/admin/products?category=${id}`, on: category === id }))]} /></div>}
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
