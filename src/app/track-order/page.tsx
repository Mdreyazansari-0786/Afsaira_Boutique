import { AccountsClosed } from "@/components/account/auth-page";
import { Tracker } from "@/components/account/tracker";
import { stagePhotos } from "@/content/account";
import { pageMetadata } from "@/lib/page-metadata";
import { accountsAreOpen } from "@/lib/server/services";

export const metadata = pageMetadata({
  title: "Track an Order",
  description: "See how far your AFSAIRA outfit has come, with your reference and mobile number.",
  path: "/track-order",
});
export const dynamic = "force-dynamic";

export default function TrackOrderPage() {
  if (!accountsAreOpen()) return <AccountsClosed tracking />;
  return (
    <div className="wrap pt-32 pb-24 lg:pt-40 lg:pb-36">
      <h1 className="display-1">Track an order</h1>
      <p className="mt-5 mb-12 max-w-[44ch] lg:text-lg">You need your reference and the mobile number you gave us.</p>
      <Tracker photos={[stagePhotos.stitching, stagePhotos.cutting, stagePhotos.finishing]} />
    </div>
  );
}
