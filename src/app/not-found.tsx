import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { MessagePage } from "@/components/layout/message-page";
import { TextLink } from "@/components/ui/text-link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <MessagePage title="Page not found" message="This address does not lead anywhere. The page may have moved.">
      <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3">
        <ButtonLink href="/">Go to the homepage</ButtonLink>
        <TextLink href="/collections">See the collections</TextLink>
      </div>
    </MessagePage>
  );
}
