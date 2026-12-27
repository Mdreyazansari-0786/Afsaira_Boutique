import { AccountsClosed } from "@/components/account/auth-page";
import { Tracker } from "@/components/account/tracker";
import { stagePhotos } from "@/content/account";
import { pageMetadata } from "@/lib/page-metadata";
import { accountsAreOpen } from "@/lib/server/services";

export const metadata = pageMetadata({
  title: "Order Tracking",
  description: "See how far your AFSAIRA outfit has come, with your reference and mobile number.",
  path: "/track-order",
});
export const dynamic = "force-dynamic";

export default function TrackOrderPage() {
  if (!accountsAreOpen()) return <AccountsClosed tracking />;
  return <Tracker photos={[stagePhotos.stitching, stagePhotos.ready, stagePhotos.finishing]} />;
}
