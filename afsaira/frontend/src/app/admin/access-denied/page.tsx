import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MessagePage } from "@/components/layout/message-page";
import { ButtonLink } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { getCustomer, identify } from "@/lib/api/session";

export const metadata: Metadata = { title: "No access" };

/** For customers who open the admin area, and for staff who open a page outside their work. */
export default async function AccessDeniedPage() {
  const { staff } = await identify();
  if (staff) {
    return (
      <MessagePage title="Your access does not include this" message="This page belongs to another part of the work. The owner can add it for you under Staff.">
        <ButtonLink href="/admin" className="mt-10 self-start">Go to the overview</ButtonLink>
      </MessagePage>
    );
  }
  const customer = await getCustomer();
  if (!customer) redirect("/admin/login");
  return (
    <MessagePage title="This area is for AFSAIRA’s team" message={`You are signed in as ${customer.email}, which is a customer account. Your own orders and appointments are under My Account.`}>
      <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3">
        <ButtonLink href="/account">Go to my account</ButtonLink>
        <TextLink href="/admin/login">Sign in with a staff account</TextLink>
      </div>
    </MessagePage>
  );
}
