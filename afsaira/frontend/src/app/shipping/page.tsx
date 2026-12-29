import { PolicyPage } from "@/components/policies/policy-page";
import { shipping } from "@/content/policies";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata({
  title: shipping.title,
  description: shipping.description,
  path: "/shipping",
  draft: !shipping.effectiveFrom,
});

export default function ShippingPage() {
  return <PolicyPage policy={shipping} />;
}
