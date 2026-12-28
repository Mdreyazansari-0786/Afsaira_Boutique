import type { Metadata } from "next";
import { WishlistView } from "@/components/shop/wishlist-view";
import { productsForVisitors } from "@/lib/server/showcase";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };
export const revalidate = 86400;

export default async function WishlistPage() {
  return (
    <div className="wrap min-h-[80svh] pt-32 pb-section">
      <h1 className="display-1 mb-head">Wishlist</h1>
      <WishlistView samples={(await productsForVisitors()).filter((product) => product.sample)} />
    </div>
  );
}
