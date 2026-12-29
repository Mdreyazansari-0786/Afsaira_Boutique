import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/account/auth-form";
import { AccountsClosed, AuthPage } from "@/components/account/auth-page";
import { signInPhotos } from "@/content/account";
import { getCustomer } from "@/lib/api/session";
import { isOpen } from "@/lib/api/website";
import { safeNext } from "@/shared/next-page";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (!(await isOpen()).accounts) return <AccountsClosed />;
  const next = safeNext((await searchParams).next);
  // The admin area has a sign-in page of its own
  if (next.startsWith("/admin")) redirect(`/admin/login?next=${encodeURIComponent(next)}`);
  if (await getCustomer()) redirect(next);
  const query = next === "/account" ? "" : `?next=${encodeURIComponent(next)}`;

  return (
    <AuthPage
      title="Sign in" lead="Follow your orders and your stitching appointments." photos={signInPhotos}
      other={{ text: "New here?", label: "Create an account", href: `/register${query}` }}
    >
      <AuthForm mode="sign-in" next={next} />
    </AuthPage>
  );
}
