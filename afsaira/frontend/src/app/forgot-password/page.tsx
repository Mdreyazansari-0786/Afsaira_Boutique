import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/account/auth-form";
import { AccountsClosed, AuthPage } from "@/components/account/auth-page";
import { resetPhotos } from "@/content/account";
import { getCustomer } from "@/lib/api/session";
import { isOpen } from "@/lib/api/website";
import { safeNext } from "@/shared/next-page";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ForgotPasswordPage({ searchParams }: PageProps<"/forgot-password">) {
  if (!(await isOpen()).accounts) return <AccountsClosed />;
  const next = safeNext((await searchParams).next);
  if (await getCustomer()) redirect(next);
  const query = next === "/account" ? "" : `?next=${encodeURIComponent(next)}`;

  return (
    <AuthPage
      title="Choose a new password" lead="Tell us your email and we send you a link." photos={resetPhotos}
      other={{ text: "Remembered it?", label: "Sign in", href: `/login${query}` }}
    >
      <AuthForm mode="reset" next={next} />
    </AuthPage>
  );
}
