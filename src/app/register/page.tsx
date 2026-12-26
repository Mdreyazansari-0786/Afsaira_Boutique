import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/account/auth-form";
import { AccountsClosed, AuthPage } from "@/components/account/auth-page";
import { registerPhotos } from "@/content/account";
import { accountsAreOpen, signInConfig } from "@/lib/server/services";
import { getCustomer, safeNext } from "@/lib/server/session";

export const metadata: Metadata = { title: "Create your account", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  if (!accountsAreOpen()) return <AccountsClosed />;
  const next = safeNext((await searchParams).next);
  if (await getCustomer()) redirect(next);
  const query = next === "/account" ? "" : `?next=${encodeURIComponent(next)}`;

  return (
    <AuthPage
      title="Create your account" lead="Keep every enquiry, quotation and order in one place." photos={registerPhotos}
      other={{ text: "Already have an account?", label: "Sign in", href: `/login${query}` }}
    >
      <AuthForm mode="register" config={signInConfig()} next={next} />
    </AuthPage>
  );
}
