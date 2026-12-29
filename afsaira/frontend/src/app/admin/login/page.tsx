import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/account/auth-form";
import { AuthPage } from "@/components/account/auth-page";
import { MessagePage } from "@/components/layout/message-page";
import { Notice } from "@/components/ui/notice";
import { TextLink } from "@/components/ui/text-link";
import { messagePhotos } from "@/content/pages";
import { adminSignInPhotos } from "@/content/admin";
import { getCustomer, identify } from "@/lib/api/session";
import { isOpen } from "@/lib/api/website";
import { safeNext } from "@/shared/next-page";

export const metadata: Metadata = { title: "Sign in" };

export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  if (!(await isOpen()).accounts) {
    return (
      <MessagePage photo={messagePhotos.closed} title="Accounts are not set up yet" message="The server has no working Firebase settings, so nobody can sign in. Fill in backend/.env, then start the backend again. The README lists every value.">
        <TextLink href="/" className="mt-10 self-start">Go to the website</TextLink>
      </MessagePage>
    );
  }
  const asked = safeNext((await searchParams).next);
  const next = asked.startsWith("/admin") && !/^\/admin\/(login|access-denied)/.test(asked) ? asked : "/admin";
  const { state, staff } = await identify();
  if (staff) redirect(next);
  const customer = state === "not-staff" ? await getCustomer() : null;
  return (
    <AuthPage title="AFSAIRA admin" lead="Sign in with your staff account. You are asked again each day." photos={adminSignInPhotos} other={{ text: "Not part of the team?", label: "Go to the website", href: "/" }}>
      {customer && <Notice className="mb-8">You are signed in as {customer.email}, which has no access here. Sign in with a staff account instead.</Notice>}
      <AuthForm mode="admin" next={next} />
    </AuthPage>
  );
}
