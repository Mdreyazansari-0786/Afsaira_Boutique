"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { TextButton } from "@/components/ui/text-link";
import { explain, send } from "./send";

/** Asks once more before deleting. */
export function DeleteMeasurements({ id, what }: { id: string; what: string }) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [step, setStep] = useState<"" | "sure" | "busy">("");
  const [problem, setProblem] = useState("");
  if (step === "") return <TextButton className="text-muted font-normal" onClick={() => setStep("sure")}>Delete<span className="sr-only"> {what}</span></TextButton>;
  const busy = step === "busy" || refreshing;
  return (
    <div className="flex flex-wrap items-center gap-x-5">
      <TextButton
        autoFocus disabled={busy}
        onClick={async () => {
          setStep("busy");
          const result = await send("/api/account/measurements", "DELETE", { id });
          setStep("sure");
          if (!result.ok && result.code !== "not-found") return setProblem(explain(result.code));
          startRefresh(() => router.refresh());
        }}
      >
        {busy ? "Deleting…" : "Yes, delete them"}
      </TextButton>
      <TextButton disabled={busy} onClick={() => setStep("")}>Keep them</TextButton>
      <p role="alert" className="text-problem basis-full empty:hidden">{problem}</p>
    </div>
  );
}
