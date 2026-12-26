import type { Metadata } from "next";
import { MessagePage } from "@/components/layout/message-page";
import { ButtonLink } from "@/components/ui/button-link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <MessagePage title="Page not found" message="This address does not lead anywhere. The page may have moved.">
      <ButtonLink href="/" className="mt-10 self-start">Go to the homepage</ButtonLink>
    </MessagePage>
  );
}
