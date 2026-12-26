import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/account/auth-form";
import { AccountsClosed, AuthPage } from "@/components/account/auth-page";
import { signInPhotos } from "@/content/account";
import { accountsAreOpen, signInConfig } from "@/lib/server/services";
import { identify } from "@/lib/server/admin/staff";
import { getCustomer, safeNext } from "@/lib/server/session";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (!accountsAreOpen()) return <AccountsClosed />;
  const next = safeNext((await searchParams).next);
  // Staff enter their password again each day, so they may see this while signed in
  if ((await getCustomer()) && !(next.startsWith("/admin") && (await identify()).state === "signed-out")) redirect(next);
  const query = next === "/account" ? "" : `?next=${encodeURIComponent(next)}`;

  return (
    <AuthPage
      title="Sign in" lead="See your enquiries, answer quotations and follow your orders." photos={signInPhotos}
      other={{ text: "New here?", label: "Create an account", href: `/register${query}` }}
    >
      <AuthForm mode="sign-in" config={signInConfig()} next={next} />
    </AuthPage>
  );
}
