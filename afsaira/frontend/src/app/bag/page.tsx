import type { Metadata } from "next";
import { BagView } from "@/components/shop/bag-view";

export const metadata: Metadata = { title: "Your bag", robots: { index: false } };

export default function BagPage() {
  return (
    <div className="wrap min-h-[80svh] pt-32 pb-section">
      <h1 className="display-1 mb-head">Your bag</h1>
      <BagView />
    </div>
  );
}
