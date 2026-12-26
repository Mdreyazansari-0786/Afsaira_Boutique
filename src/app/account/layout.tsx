import type { Metadata } from "next";
import { AccountNav } from "@/components/account/account-nav";
import { AccountsClosed } from "@/components/account/auth-page";
import { accountsAreOpen } from "@/lib/server/services";

export const metadata: Metadata = { title: "Your Account", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Only the frame. Each page checks for itself who is signed in. */
export default function AccountLayout({ children }: LayoutProps<"/account">) {
  if (!accountsAreOpen()) return <AccountsClosed />;
  return (
    <div className="wrap pt-28 pb-24 lg:pt-32 lg:pb-36">
      <AccountNav />
      {children}
    </div>
  );
}
