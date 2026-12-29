import { PolicyPage } from "@/components/policies/policy-page";
import { refunds } from "@/content/policies";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata({
  title: refunds.title,
  description: refunds.description,
  path: "/refunds",
  draft: !refunds.effectiveFrom,
});

export default function RefundsPage() {
  return <PolicyPage policy={refunds} />;
}
