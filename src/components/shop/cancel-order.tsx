"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { explain, send } from "@/components/account/send";
import { TextButton } from "@/components/ui/text-link";

const messages = {
  paying: "Your bank is still working on a payment for this order, so it cannot be cancelled right now. Please wait a few minutes.",
  changed: "This order has changed. The page now shows the latest.",
};

/** For an order that has not been paid. */
export function CancelOrder({ id }: { id: string }) {
  const router = useRouter();
  const [refreshing, refresh] = useTransition();
  const [step, setStep] = useState<"" | "sure" | "busy">("");
  const [problem, setProblem] = useState("");
  const busy = step === "busy" || refreshing;
  const cancel = async () => {
    setStep("busy");
    const result = await send("/api/account/orders", "DELETE", { order: id });
    setStep("");
    if (!result.ok) setProblem(explain(result.code, messages));
    refresh(() => router.refresh());
  };
  return (
    <div className="mt-6">
      {step === "" ? <TextButton onClick={() => setStep("sure")} className="text-muted">Cancel this order</TextButton> : (
        <div className="flex flex-wrap gap-x-7">
          <TextButton onClick={cancel} disabled={busy} autoFocus>{busy ? "Cancelling…" : "Yes, cancel it"}</TextButton>
          <TextButton onClick={() => setStep("")} disabled={busy}>Keep it</TextButton>
        </div>
      )}
      <p role="alert" className="text-problem font-medium empty:hidden">{problem}</p>
    </div>
  );
}
