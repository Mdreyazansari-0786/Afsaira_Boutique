import { PolicyPage } from "@/components/policies/policy-page";
import { terms } from "@/content/policies";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata({
  title: terms.title,
  description: terms.description,
  path: "/terms",
  draft: !terms.effectiveFrom,
});

export default function TermsPage() {
  return <PolicyPage policy={terms} />;
}
