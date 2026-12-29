import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ActionButton } from "@/components/admin/action-button";
import { ActionForm, type FormField } from "@/components/admin/action-form";
import { Reorder } from "@/components/admin/reorder";
import { AdminPage, Fold, Panel } from "@/components/admin/ui";
import { categoryPhoto } from "@/content/home";
import { listCategories } from "@/lib/api/admin";
import { requireStaff } from "@/lib/api/session";

export const metadata: Metadata = { title: "Categories" };

const fields = (name = "", text = ""): FormField[] => [
  { name: "name", label: "Name", start: name, maxLength: 40 },
  { name: "text", label: "One line under the name", optional: true, wide: true, start: text, maxLength: 160 },
];

export default async function CategoriesPage() {
  await requireStaff("/admin/categories", "website");
  const list = await listCategories();
  return (
    <AdminPage title="Categories" lead={<p>How visitors find their way through the shop. The menus and the homepage show them in this order.</p>}>
      <Panel title="Add a category" className="mt-10">
        <Fold label="Name a new category"><ActionForm action="category.add" fixed={{ shown: true }} fields={fields()} submit="Add the category" done="Added at the end of the list." again /></Fold>
      </Panel>
      <Panel title="All categories" className="mt-14">
        <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 xl:grid-cols-4">
          {list.map(({ id, name, text, shown, products, builtIn }) => {
            const { image, position } = categoryPhoto(id);
            return (
              <li key={id}>
                <Link href={`/admin/products?category=${id}`} className="group block">
                  <span data-tilt="card" className={`relative block aspect-5/4 overflow-hidden ${shown ? "" : "opacity-45"}`}><Image src={image} alt="" fill sizes="(min-width: 80rem) 18rem, 45vw" className="object-cover" style={{ objectPosition: position }} /></span>
                  <span className="mt-4 block font-serif text-2xl break-words"><span className="stitch-link">{name}</span></span>
                </Link>
                {text && <p>{text}</p>}
                <p className="text-muted caption mt-1">{id === "new-arrivals" ? "Holds every product marked as new" : products === 1 ? "1 product" : `${products} products`}{!shown && ", hidden"}</p>
                <Fold label="Edit"><ActionForm key={name + text} action="category.edit" fixed={{ category: id, shown }} fields={fields(name, text)} submit="Save" columns="" /></Fold>
                <Reorder action="category.order" ids={list.map((one) => one.id)} id={id} about={name} />
                <ActionButton action="category.edit" data={{ category: id, name, text, shown: !shown }} label={shown ? "Hide" : "Show in the shop"} about={name} />
                {!builtIn && products === 0 && <ActionButton action="category.remove" data={{ category: id }} label="Delete" about={name} look="quiet" sure="The category is deleted for good." />}
              </li>
            );
          })}
        </ul>
      </Panel>
    </AdminPage>
  );
}
