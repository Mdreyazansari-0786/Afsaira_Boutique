"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { explain, send } from "@/components/account/send";
import { Button } from "@/components/ui/button";
import { TextButton } from "@/components/ui/text-link";
import type { AppointmentStatus } from "@/shared/orders/stages";
import type { VisitType } from "@/shared/booking/slots";
import { SlotPicker } from "./slot-picker";

export type VisitCard = {
  id: string; type: VisitType; kind: string; status: AppointmentStatus; label: string; reference: string | null; open: boolean;
  /** Dates already in words. */
  asked: string; confirmed: string | null; place: string | null; proposed: { when: string; by: "staff" | "customer"; note: string | null } | null; note: string | null;
};

const messages = {
  "slot-taken": "This time has just been taken. Please choose another one.",
  changed: "This appointment has changed in the meantime. The page now shows the latest.",
  "not-found": "This appointment can no longer be changed here. Please contact us.",
};

/** Where an appointment stands, and what the customer can answer. `who` is given when there is no account. */
export function Visit({ visit, who, onSaved }: { visit: VisitCard; who?: { reference: string; phone: string }; onSaved?: () => void }) {
  const router = useRouter();
  const [refreshing, refresh] = useTransition();
  const [step, setStep] = useState<"" | "move" | "cancel">("");
  const [busy, setBusy] = useState(false);
  const [slot, setSlot] = useState({ date: "", time: "" });
  const [turn, setTurn] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const waiting = busy || refreshing;
  const { proposed, status } = visit;
  const theirTurn = status === "reschedule" && proposed?.by === "staff";

  const say = async (answer: "accept" | "move" | "cancel") => {
    if (answer === "move" && !(slot.date && slot.time)) return setErrors(slot.date ? { time: "Choose a time." } : { date: "Choose a day." });
    setBusy(true);
    setErrors({});
    const body = { answer, ...(answer === "move" && slot) };
    const result = who ? await send("/stitching/bookings/answer", "POST", { who, answer: { appointment: visit.id, ...body } }) : await send(`/stitching/bookings/${visit.id}`, "PATCH", body);
    setBusy(false);
    if (result.code === "slot-taken") {
      setSlot((now) => ({ ...now, time: "" }));
      setTurn((n) => n + 1);
    }
    if (!result.ok) setErrors({ form: explain(result, messages) });
    if (result.ok) setStep("");
    if (result.ok || result.code === "changed") {
      onSaved?.();
      refresh(() => router.refresh());
    }
  };

  return (
    <article className="visit">
      <div>
        <h3 className="font-serif text-2xl">{visit.type === "store" ? "At the store" : "At your home"}</h3>
        {visit.reference && <p className="text-muted caption">For {visit.reference}</p>}
      </div>
      <div>
        {status === "confirmed" && <p className="text-lg">{visit.confirmed}</p>}
        {status === "requested" && <p className="text-lg">You asked for {visit.asked}</p>}
        {status === "reschedule" && proposed && (
          <>
            <p className="text-lg">{proposed.by === "staff" ? "We propose" : "You asked for"} {proposed.when}</p>
            <p className="text-muted caption">Instead of {visit.confirmed ?? visit.asked}</p>
            {proposed.note && <p className="mt-2">{proposed.note}</p>}
          </>
        )}
        {(status === "completed" || status === "cancelled") && <p>{visit.confirmed ?? visit.asked}</p>}
        {visit.place && status === "confirmed" && <p>{visit.place}</p>}
        <p className="mt-1"><span className="badge">{visit.label}</span></p>
        {status === "requested" && <p className="text-muted caption mt-2">It counts once we have confirmed it.</p>}
        {visit.note && <p className="text-muted caption mt-2 break-words whitespace-pre-line">{visit.note}</p>}

        {visit.open && step === "" && (
          <div className="mt-3 flex flex-wrap items-center gap-x-7 gap-y-1">
            {theirTurn && <Button size="small" busy={waiting} onClick={() => say("accept")}>Yes, this suits me</Button>}
            <TextButton onClick={() => { setStep("move"); setErrors({}); }}>Ask for another time</TextButton>
            <TextButton onClick={() => { setStep("cancel"); setErrors({}); }} className="text-muted">Cancel</TextButton>
          </div>
        )}
        {step === "cancel" && (
          <div className="mt-3 flex flex-wrap items-center gap-x-7">
            <TextButton disabled={waiting} autoFocus onClick={() => say("cancel")}>{waiting ? "Cancelling…" : "Yes, cancel it"}</TextButton>
            <TextButton disabled={waiting} onClick={() => setStep("")}>Keep it</TextButton>
          </div>
        )}
        {step === "move" && (
          <div className="mt-6">
            <SlotPicker type={visit.type} {...slot} errors={errors} turn={turn} onChange={(change) => { setSlot((now) => ({ ...now, ...change })); setErrors({}); }} />
            <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-2">
              <Button size="small" busy={waiting} onClick={() => say("move")}>{waiting ? "Sending…" : "Ask for this time"}</Button>
              <TextButton disabled={waiting} onClick={() => setStep("")}>Go back</TextButton>
            </div>
          </div>
        )}
        <p role="alert" className="text-problem mt-2 font-medium empty:hidden">{errors.form}</p>
      </div>
    </article>
  );
}
