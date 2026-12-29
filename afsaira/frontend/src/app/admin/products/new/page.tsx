import type { Metadata } from "next";
import Link from "next/link";
import { NewProductForm } from "@/components/admin/new-product-form";
import { AdminPage } from "@/components/admin/ui";
import { listCategories } from "@/lib/api/admin";
import { requireStaff } from "@/lib/api/session";
import { NEW_ARRIVALS } from "@/shared/content/categories";

export const metadata: Metadata = { title: "New product" };

export default async function NewProductPage() {
  await requireStaff("/admin/products/new", "website");
  const categories = (await listCategories()).filter(({ id }) => id !== NEW_ARRIVALS).map(({ id, name }) => ({ value: id, label: name }));
  return (
    <AdminPage title="New product" lead={<p>Pictures, details, price and stock in one go. <Link href="/admin/products" className="stitch-link" data-on="">Back to all products</Link></p>}>
      <NewProductForm categories={categories} />
    </AdminPage>
  );
}
