"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { explain, send } from "@/components/account/send";
import type { ActionName } from "@/shared/admin/shapes";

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
  "needs-ewaybill": "A parcel worth ₹50,000 or more needs an e-way bill. Make one on the government's e-way bill website and enter its number.",
  "old-price": "This price is out of date. Ask for prices again.",
  courier: "The courier service did not do this. The page now says why.",
  "courier-quiet": "The courier service gave no news just now. Try again later.",
  busy: "Someone is booking this right now. Wait a minute, then look again.",
  "no-account": "There is no confirmed account with this email. Ask them to create one on the website and open the link in the email first.",
  yourself: "You cannot change your own access. Another owner has to do it.",
  "too-large": "This picture is too large. Try a smaller one.",
  "order-open": "An order is still being made or delivered. Finish or cancel it first.",
  "is-staff": "This person has staff access. Take that away first, under Staff.",
  erased: "The customer asked us to delete their details, so this order cannot be opened again. Start with a new enquiry.",
  "slot-taken": "Another appointment holds this time. Choose a different one.",
  "no-store-address": "Add the store's address first, under Settings. The customer has to know where to go.",
  "stock-moved": "A piece was sold while you were typing, so nothing was changed. The page now shows the latest numbers.",
  "too-many-pictures": "A product can have 12 pictures. Delete one first.",
  "category-exists": "There is already a category with this name.",
  "bad-name": "Use at least two letters or numbers from A to Z in the name.",
  "too-many-categories": "40 categories is the most.",
  "category-in-use": "Products are filed under this category. Move them first, or hide the category.",
  "category-built-in": "The shop needs this category, so it cannot be removed. You can hide it.",
  "no-category": "One of the categories no longer exists. Reload the page and choose again.",
  "not-staff": "This account has no access to the admin area.",
  "last-picture": "A product needs at least one picture. Add another before you delete this one.",
  "film-missing": "The film did not reach Cloudinary. Upload it again.",
  "film-too-long": "This film is too long or too large. Use at most 90 seconds and 100 MB.",
  "signed-out": "You have been signed out. Open the sign-in page in a new tab, sign in, then try again here.",
};
export const explainToStaff = (result: Parameters<typeof explain>[0]) => explain(result, messages);

/** The public pages keep what they read for a minute. This makes them read it again at once. If it fails, they follow a minute later. */
export const refreshWebsite = () => fetch("/refresh", { method: "POST", signal: AbortSignal.timeout(10_000) }).catch(() => {});

/** Most changes are named actions. Products have addresses of their own. */
export type Target = ActionName | { method: "PUT" | "PATCH" | "DELETE"; path: string };

/** Sends one change and then loads the page's facts again from the server, or goes on to `then`. */
export function useAction(target: Target, then?: string) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  const run = async (data: Record<string, unknown>) => {
    setSending(true);
    setErrors({});
    setSaved(false);
    const result = typeof target === "string" ? await send("/admin/actions", "POST", { action: target, ...data }) : await send(target.path, target.method, data);
    if (result.ok) await refreshWebsite();
    setSending(false);
    if (result.ok) setSaved(true);
    else setErrors({ form: explainToStaff(result), ...result.errors });
    if (result.ok && then) startRefresh(() => router.replace(then));
    else if (result.ok || ["changed", "courier", "old-price", "busy", "stock-moved", "slot-taken"].includes(result.code)) startRefresh(() => router.refresh());
    return result.ok;
  };
  return { run, busy: sending || refreshing, errors, saved, clear: () => { setErrors({}); setSaved(false); } };
}
