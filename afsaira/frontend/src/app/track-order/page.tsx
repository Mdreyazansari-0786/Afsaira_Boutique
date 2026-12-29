import { AccountsClosed } from "@/components/account/auth-page";
import { Tracker } from "@/components/account/tracker";
import { stagePhotos } from "@/content/account";
import { pageMetadata } from "@/lib/page-metadata";
import { isOpen } from "@/lib/api/website";

export const metadata = pageMetadata({
  title: "Order Tracking",
  description: "See how far your AFSAIRA outfit has come, with your reference and mobile number.",
  path: "/track-order",
});
export const dynamic = "force-dynamic";

export default async function TrackOrderPage() {
  if (!(await isOpen()).accounts) return <AccountsClosed tracking />;
  return <Tracker photos={[stagePhotos.stitching, stagePhotos.ready, stagePhotos.finishing]} />;
}
