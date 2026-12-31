import Link from "next/link";
import { Notice } from "@/components/ui/notice";
import { TextLink } from "@/components/ui/text-link";
import { MessagePage } from "@/components/layout/message-page";
import { SplitPage } from "@/components/layout/split-page";
import type { StackPhoto } from "@/components/three-d/photo-stack";
import { Emblem } from "@/components/three-d/emblem";
import { ContactList } from "@/components/ui/contact-list";
import { accountText } from "@/content/account";
import { messagePhotos } from "@/content/pages";

/** Shown in place of any account page until accounts are switched on. */
export function AccountsClosed({ tracking }: { tracking?: boolean }) {
  return (
    <MessagePage title={tracking ? accountText.trackClosedTitle : accountText.closedTitle} message={tracking ? accountText.trackClosed : accountText.closed} photo={tracking ? messagePhotos.tracking : messagePhotos.closed}>
      {tracking && <ContactList className="mt-10 max-w-md" />}
      <TextLink href="/custom-stitching" className="mt-10 self-start">See the custom stitching form</TextLink>
    </MessagePage>
  );
}

type Props = {
  title: string; lead: string; photos: [StackPhoto, StackPhoto]; children: React.ReactNode;
  other: { text: string; label: string; href: string };
  /** AFSAIRA's emblem above the title, where the page has no header. */
  mark?: boolean;
};

/** Sign-in pages: the form on one side, a tall photograph on the other. */
export function AuthPage({ title, lead, photos, other, mark, children }: Props) {
  return (
    <SplitPage photo={photos[0]} detail={photos[1]} phone="band">
      <div className="max-w-xl lg:my-auto lg:w-full">
        {mark && <div data-emblem className="mb-6 w-24"><Emblem width={140} eager /></div>}
        <h1 className="display-2">{title}</h1>
        <p className="mt-4 mb-9 max-w-[44ch] lead">{lead}</p>
        {children}
        <noscript><Notice className="mt-6">Signing in needs JavaScript. You can also contact us directly.</Notice></noscript>
        <p className="border-line mt-9 border-t pt-6">
          {other.text}{" "}
          <Link href={other.href} className="stitch-link font-medium" data-on="">{other.label}</Link>
        </p>
      </div>
    </SplitPage>
  );
}
