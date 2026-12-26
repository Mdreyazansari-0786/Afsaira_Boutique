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
  "too-much": "This is more than what is left to pay.",
  "refund-too-much": "This is more than has been received.",
  "no-account": "There is no confirmed account with this email. Ask them to create one on the website and open the link in the email first.",
  yourself: "You cannot change your own access. Another owner has to do it.",
  "too-large": "This picture is too large. Try a smaller one.",
  "signed-out": "You have been signed out. Open the sign-in page in a new tab, sign in, then try again here.",
};
export const explainToStaff = (code: string) => explain(code, messages);

/** Sends one change and then loads the page's facts again from the server. */
export function useAction(action: ActionName) {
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
    if (result.ok || result.code === "changed") startRefresh(() => router.refresh());
    return result.ok;
  };
  return { run, busy: sending || refreshing, errors, saved, clear: () => { setErrors({}); setSaved(false); } };
}
