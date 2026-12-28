import { ShopPage, shopIntro } from "@/components/shop/shop-page";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata({ title: "Ready to Wear", description: `${shopIntro.text} Kurtis, suits, lehengas, palazzos, festive, bridal and girls’ wear.`, path: "/shop" });
/** Rebuilt when staff change a product, and once a day in any case. */
export const revalidate = 86400;

export default function Page() {
  return <ShopPage category={null} />;
}
