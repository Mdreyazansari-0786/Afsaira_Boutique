"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, Problem } from "@/components/ui/field";
import { explain, focusFirstError, send } from "./send";

const messages = {
  changed: "We have gone on in the meantime, so this answer was not saved. Reload the page to see the latest, or contact us.",
  "not-found": "This question is no longer open. Reload the page to see the latest.",
};

/** Something AFSAIRA needs to know before the quotation, with room to answer. */
export function QuestionPanel({ enquiry, question }: { enquiry: string; question: { id: string; text: string } }) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [answer, setAnswer] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const waiting = busy || refreshing;

  const submit = async () => {
    if (waiting) return;
    setBusy(true);
    setErrors({});
    const result = await send("/api/account/answer", "POST", { enquiry, question: question.id, answer });
    setBusy(false);
    if (result.ok) return startRefresh(() => router.refresh());
    setErrors({ ...result.errors, form: explain(result.code, messages) });
    focusFirstError(form.current);
  };

  return (
    <section className="border-gold mt-16 max-w-3xl border border-dashed p-5 sm:p-8 lg:mt-20">
      <h2 className="display-3">Our question</h2>
      <p className="lead mt-4 break-words whitespace-pre-line">{question.text}</p>
      <form
        ref={form} noValidate className="mt-7 grid gap-6"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <Field name="answer" label="Your answer" rows={4} maxLength={1000} value={answer} error={errors.answer} onChange={(value) => { setAnswer(value); setErrors({}); }} />
        <div>
          <Button type="submit" busy={waiting}>{waiting ? "Sending…" : "Send your answer"}</Button>
          <div role="alert"><Problem name="form" message={errors.form} /></div>
        </div>
      </form>
    </section>
  );
}
