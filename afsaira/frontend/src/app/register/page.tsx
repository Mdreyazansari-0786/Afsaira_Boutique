import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/account/auth-form";
import { AccountsClosed, AuthPage } from "@/components/account/auth-page";
import { registerPhotos } from "@/content/account";
import { getCustomer } from "@/lib/api/session";
import { isOpen } from "@/lib/api/website";
import { safeNext } from "@/shared/next-page";

export const metadata: Metadata = { title: "Create your account", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  if (!(await isOpen()).accounts) return <AccountsClosed />;
  const next = safeNext((await searchParams).next);
  if (await getCustomer()) redirect(next);
  const query = next === "/account" ? "" : `?next=${encodeURIComponent(next)}`;

  return (
    <AuthPage
      title="Create your account" lead="Your orders, addresses and stitching appointments in one place." photos={registerPhotos}
      other={{ text: "Already have an account?", label: "Sign in", href: `/login${query}` }}
    >
      <AuthForm mode="register" next={next} />
    </AuthPage>
  );
}
