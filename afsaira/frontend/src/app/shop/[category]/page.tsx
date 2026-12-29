import { notFound } from "next/navigation";
import { ShopPage } from "@/components/shop/shop-page";
import { findCategory } from "@/lib/api/website";
import { pageMetadata } from "@/lib/page-metadata";
import { categoryIds } from "@/shared/content/categories";

export const revalidate = 60;
export const generateStaticParams = () => categoryIds.map((category) => ({ category }));

export async function generateMetadata({ params }: PageProps<"/shop/[category]">) {
  const found = await findCategory((await params).category);
  if (!found) return {};
  return pageMetadata({ title: found.name, description: `${found.text} From AFSAIRA, Boutique & Fashion Designer.`.trim(), path: `/shop/${found.id}` });
}

export default async function Page({ params }: PageProps<"/shop/[category]">) {
  const category = (await findCategory((await params).category)) ?? notFound();
  return <ShopPage category={category} />;
}
