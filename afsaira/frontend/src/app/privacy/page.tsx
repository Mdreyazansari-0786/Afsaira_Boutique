import { PolicyPage } from "@/components/policies/policy-page";
import { privacy } from "@/content/policies";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata({
  title: privacy.title,
  description: privacy.description,
  path: "/privacy",
  draft: !privacy.effectiveFrom,
});

export default function PrivacyPage() {
  return <PolicyPage policy={privacy} />;
}
