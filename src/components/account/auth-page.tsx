import Link from "next/link";
import { Notice } from "@/components/ui/notice";
import { TextLink } from "@/components/ui/text-link";
import { MessagePage } from "@/components/layout/message-page";
import { PhotoStack, type StackPhoto } from "@/components/three-d/photo-stack";
import { ContactList } from "@/components/ui/contact-list";
import { accountText } from "@/content/account";

/** Shown in place of any account page until accounts are switched on. */
export function AccountsClosed({ tracking }: { tracking?: boolean }) {
  return (
    <MessagePage title={tracking ? accountText.trackClosedTitle : accountText.closedTitle} message={tracking ? accountText.trackClosed : accountText.closed}>
      {tracking && <ContactList className="mt-10 max-w-md" />}
      <TextLink href="/custom-stitching" className="mt-10 self-start">See the custom stitching form</TextLink>
    </MessagePage>
  );
}

type Props = {
  title: string; lead: string; photos: StackPhoto[]; children: React.ReactNode;
  other: { text: string; label: string; href: string };
};

/** Sign-in pages: the form on one side, photographs in 3D on the other. */
export function AuthPage({ title, lead, photos, other, children }: Props) {
  return (
    <div className="wrap grid items-center gap-x-column gap-y-14 pt-page pb-section lg:min-h-svh lg:grid-cols-12">
      <div className="max-w-xl lg:col-span-6">
        <h1 className="display-2">{title}</h1>
        <p className="mt-4 mb-9 max-w-[44ch] lead">{lead}</p>
        {children}
        <noscript><Notice className="mt-6">Signing in needs JavaScript. You can also contact us directly.</Notice></noscript>
        <p className="border-line mt-9 border-t border-dashed pt-6">
          {other.text}{" "}
          <Link href={other.href} className="stitch-link font-medium" data-on="">{other.label}</Link>
        </p>
      </div>
      <PhotoStack photos={photos} sizes="(min-width: 64rem) 32vw, 80vw" className="mx-auto w-full max-w-md max-lg:hidden lg:col-span-6 lg:max-w-lg" />
    </div>
  );
}
