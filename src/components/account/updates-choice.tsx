"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { explain, send } from "./send";

/** WhatsApp updates for one enquiry, on or off. */
export function UpdatesChoice({ enquiry, on }: { enquiry: string; on: boolean }) {
  const router = useRouter();
  const [refreshing, refresh] = useTransition();
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");
  const change = async () => {
    setSending(true);
    setProblem("");
    const result = await send("/api/account/whatsapp", "POST", { enquiry, on: !on });
    setSending(false);
    if (result.ok) refresh(() => router.refresh());
    else setProblem(explain(result.code));
  };
  return (
    <div className="mt-6">
      <p className="text-muted max-w-[48ch]">
        {on ? "AFSAIRA sends you updates about this on WhatsApp. To stop them, reply STOP there or switch them off here." : "You can get updates about this from AFSAIRA on WhatsApp. You can stop them at any time."}
      </p>
      <button type="button" disabled={sending || refreshing} onClick={change} className="min-h-11 cursor-pointer font-medium disabled:cursor-wait">
        <span className="stitch-link" data-on="">{sending || refreshing ? "Saving…" : on ? "Switch WhatsApp updates off" : "Send me WhatsApp updates"}</span>
      </button>
      <p role="alert" className="text-problem font-medium empty:hidden">{problem}</p>
    </div>
  );
}
