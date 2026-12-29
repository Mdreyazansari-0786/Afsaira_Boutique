import { ShopPage, shopIntro } from "@/components/shop/shop-page";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata({ title: "Ready to Wear", description: `${shopIntro.text} Kurtis, suits, lehengas, palazzos, festive, bridal and girls’ wear.`, path: "/shop" });
/** Rebuilt when staff change a product, and at most a minute late in any case. */
export const revalidate = 60;

export default function Page() {
  return <ShopPage category={null} />;
}
