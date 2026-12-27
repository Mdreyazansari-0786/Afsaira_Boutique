import { AccountsClosed } from "@/components/account/auth-page";
import { Tracker } from "@/components/account/tracker";
import { PageHeading } from "@/components/ui/section";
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
    <div className="wrap pt-page pb-section">
      <PageHeading title="Track an order" lead="You need your reference and the mobile number you gave us." className="mb-head" />
      <Tracker photos={[stagePhotos.stitching, stagePhotos.cutting, stagePhotos.finishing]} />
    </div>
  );
}
