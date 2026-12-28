import { notFound } from "next/navigation";
import { ShopPage } from "@/components/shop/shop-page";
import { categories, categoryIds, isCategory } from "@/content/categories";
import { pageMetadata } from "@/lib/page-metadata";

export const revalidate = 86400;
export const dynamicParams = false;
export const generateStaticParams = () => categoryIds.map((category) => ({ category }));

export async function generateMetadata({ params }: PageProps<"/shop/[category]">) {
  const { category } = await params;
  if (!isCategory(category)) return {};
  const { name, text } = categories[category];
  return pageMetadata({ title: name, description: `${text} From AFSAIRA, Boutique & Fashion Designer.`, path: `/shop/${category}` });
}

export default async function Page({ params }: PageProps<"/shop/[category]">) {
  const { category } = await params;
  if (!isCategory(category)) notFound();
  return <ShopPage category={category} />;
}
