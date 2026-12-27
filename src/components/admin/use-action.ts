"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { explain, send } from "@/components/account/send";
import type { ActionName } from "@/lib/admin/shapes";

const messages: Record<string, string> = {
  changed: "Someone changed this in the meantime, so nothing was saved. The page now shows the latest. Please check it and try again.",
  "not-found": "This no longer exists. Go back to the list.",
  "not-allowed": "Your access does not include this. Ask the owner.",
  "advance-first": "Record the advance first. Work starts after that.",
  "quality-first": "The outfit has to pass the quality check first.",
  "balance-first": "The balance is still to be paid. Record the payment first, or ask someone with money access to let the outfit go.",
  "too-much": "This is more than what is left to pay.",
  "refund-too-much": "This is more than has been received.",
  "payments-off": "The Razorpay keys are not filled in, so there is nobody to ask.",
  "online-payment": "Razorpay recorded this payment, so it cannot be crossed out here. To give money back, make the refund in Razorpay. It then appears here by itself.",
  "parcel-first": "A courier is booked for this order. Cancel the courier first, or let the courier's own news move the order.",
  "needs-ewaybill": "An outfit worth ₹50,000 or more needs an e-way bill. Make one on the government's e-way bill website and enter its number.",
  "old-price": "This price is out of date. Ask for prices again.",
  courier: "The courier service did not do this. The page now says why.",
  "courier-quiet": "The courier service gave no news just now. Try again later.",
  busy: "Someone is booking this right now. Wait a minute, then look again.",
  "no-account": "There is no confirmed account with this email. Ask them to create one on the website and open the link in the email first.",
  yourself: "You cannot change your own access. Another owner has to do it.",
  "too-large": "This picture is too large. Try a smaller one.",
  "order-open": "An order is still being made or delivered. Finish or cancel it first.",
  "is-staff": "This person has staff access. Take that away first, under Staff.",
  erased: "The customer asked us to delete their measurements, so this order cannot be opened or measured again. Start with a new enquiry.",
  "signed-out": "You have been signed out. Open the sign-in page in a new tab, sign in, then try again here.",
};
export const explainToStaff = (code: string) => explain(code, messages);

/** Sends one change and then loads the page's facts again from the server, or goes on to `then`. */
export function useAction(action: ActionName, then?: string) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  const run = async (data: Record<string, unknown>) => {
    setSending(true);
    setErrors({});
    setSaved(false);
    const result = await send("/api/admin/actions", "POST", { action, ...data });
    setSending(false);
    if (result.ok) setSaved(true);
    else setErrors({ form: explainToStaff(result.code), ...result.errors });
    if (result.ok && then) startRefresh(() => router.replace(then));
    else if (result.ok || ["changed", "courier", "old-price", "busy"].includes(result.code)) startRefresh(() => router.refresh());
    return result.ok;
  };
  return { run, busy: sending || refreshing, errors, saved, clear: () => { setErrors({}); setSaved(false); } };
}
