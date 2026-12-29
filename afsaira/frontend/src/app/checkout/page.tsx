import type { Metadata } from "next";
import { AccountsClosed } from "@/components/account/auth-page";
import { CheckoutForm } from "@/components/shop/checkout-form";
import { requireCustomer } from "@/lib/api/session";
import { isOpen } from "@/lib/api/website";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Orders belong to an account, so that they can be followed, paid and changed later. */
export default async function CheckoutPage() {
  if (!(await isOpen()).accounts) return <AccountsClosed />;
  const { name, phone, address, email } = await requireCustomer("/checkout");
  return (
    <div className="wrap min-h-[80svh] pt-32 pb-section">
      <h1 className="display-1 mb-head">Checkout</h1>
      <CheckoutForm address={address ?? { name, phone: phone ?? "", line1: "", line2: "", city: "", state: "", pincode: "" }} email={email} />
    </div>
  );
}
