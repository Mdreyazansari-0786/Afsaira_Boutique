"use client";

import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Notice } from "@/components/ui/notice";
import { Button } from "@/components/ui/button";
import { TextButton, TextLink } from "@/components/ui/text-link";
import type { GarmentChoice } from "@/lib/enquiry/options";
import { Emblem } from "@/components/three-d/emblem";
import { stitchingPage } from "@/content/stitching-form";
import { checkStep, steps, type Draft, type Errors } from "@/lib/enquiry/schema";
import { clearDraft, saveDraft, useDraft } from "./draft-store";
import { OutfitBoard } from "./outfit-board";
import { StepPanel, type SavedForForm } from "./step-panels";
import { markMissing, removePicture } from "./upload-pictures";

const easeOut = [0.23, 1, 0.32, 1] as const;
const LAST = steps.length - 1;
const PICTURES = steps.findIndex((step) => step.id === "pictures");

/** Said plainly, and never claiming more than we know. */
const messages: Record<string, string> = {
  closed: "Online booking is not switched on, so nothing was sent. Please contact us directly.",
  "too-many": "Several enquiries have come from this connection or mobile number. Nothing was sent. Please try again later, or contact us directly.",
  "missing-pictures": "A picture is no longer stored, so nothing was sent. Use Change beside the pictures to remove it or add it again.",
  invalid: "Some answers need another look. Nothing was sent.",
  "not-saved": "Your enquiry was not saved. Your answers are still here, so please try again in a moment.",
  offline: "We could not confirm that your enquiry arrived. Check your connection and press Send again. It will not be sent twice.",
};

type Known = Pick<Draft, "name" | "phone" | "email" | "line1" | "line2" | "city" | "state" | "pincode">;

export function StitchingForm({ open, accounts, updates, customer, saved, garment, girl }: { open: boolean; accounts: boolean; updates: boolean; customer: Known | null; saved: SavedForForm[]; garment?: GarmentChoice; girl?: boolean }) {
  const { draft, pictures, step, reached } = useDraft();
  const reduced = useReducedMotion();
  const [direction, setDirection] = useState<1 | -1>(1);
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [reference, setReference] = useState("");
  const [inAccount, setInAccount] = useState(false);
  const [visit, setVisit] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const attempt = useRef<{ id: string; content: string } | null>(null);
  const moved = useRef(false);

  // Someone signed in does not type their details again
  useEffect(() => {
    if (!customer) return;
    saveDraft((saved) => {
      const { name, phone, email } = saved.draft;
      return name || phone || email ? saved : { ...saved, draft: { ...saved.draft, ...customer } };
    });
  }, [customer]);

  // Coming from a garment in a collection. The choice then leaves the address,
  // so that reloading does not undo a change made here.
  useEffect(() => {
    if (!garment) return;
    saveDraft((saved) => ({ ...saved, step: 0, draft: { ...saved.draft, garment, wearer: girl ? "girl" : saved.draft.wearer } }));
    window.history.replaceState(null, "", window.location.pathname);
  }, [garment, girl]);

  // Warn before leaving only while something is on its way
  useEffect(() => {
    if (!sending) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [sending]);

  const set = (change: Partial<Draft>) => {
    saveDraft((saved) => ({ ...saved, draft: { ...saved.draft, ...change } }));
    // A message goes away once its answer changes
    setErrors((now) => {
      const next = { ...now };
      for (const key of Object.keys(change)) delete next[key];
      if (change.measurements) {
        for (const id of Object.keys(next)) {
          const measure = id.split(".")[1];
          if (measure && change.measurements[measure] !== draft.measurements[measure]) delete next[id];
        }
      }
      delete next.form;
      return next;
    });
  };

  // Once the failed picture is stored or removed, its message has no reason to stay
  const shown = pictures.some((p) => p.state === "failed") ? errors : { ...errors, pictures: "" };

  const showErrors = (found: Errors) => {
    setErrors(found);
    requestAnimationFrame(() => {
      const first = top.current?.querySelector<HTMLElement>("[aria-invalid], fieldset[aria-describedby]");
      const target = first?.matches("fieldset") ? first.querySelector<HTMLElement>("input") : first;
      target?.focus({ preventScroll: true });
      first?.scrollIntoView({ block: "center" });
    });
  };

  const goTo = (next: number) => {
    setDirection(next >= step ? 1 : -1);
    setErrors({});
    moved.current = true;
    saveDraft((saved) => ({ ...saved, step: next, reached: Math.max(saved.reached, next) }));
  };

  const forward = () => {
    const found = checkStep(step, draft);
    // Pictures may go on uploading during the next steps, but a failed one needs a decision
    if (step === PICTURES && pictures.some((p) => p.state === "failed")) found.pictures = "A picture was not uploaded. Try it again or remove it.";
    if (Object.keys(found).length) return showErrors(found);
    if (reached === LAST) return goTo(LAST);
    goTo(step + 1);
  };
  const back = () => goTo(step - 1);

  const send = async () => {
    const earlier = steps.slice(0, LAST).findIndex((_, i) => Object.keys(checkStep(i, draft)).length > 0);
    const found = checkStep(LAST, draft);
    if (earlier >= 0) found.form = `Something is missing under "${steps[earlier]?.title}". Use Change to finish it.`;
    else if (pictures.some((p) => p.state === "failed")) found.form = "A picture was not uploaded. Use Change beside the pictures to try again or remove it.";
    else if (pictures.some((p) => p.state !== "stored")) found.form = "A picture is still uploading. Wait a moment, then press Send again.";
    if (Object.keys(found).length) return showErrors(found);

    // The same content keeps the same id, so trying again cannot create a second enquiry
    const content = JSON.stringify(draft);
    if (attempt.current?.content !== content) attempt.current = { id: crypto.randomUUID(), content };

    const company = top.current?.querySelector<HTMLInputElement>("[name=company]")?.value ?? "";
    const body = JSON.stringify({ id: attempt.current.id, company, answers: draft });

    setSending(true);
    setErrors({});
    let code = "offline";
    try {
      const response = await fetch("/api/enquiries", { method: "POST", headers: { "Content-Type": "application/json" }, body, signal: AbortSignal.timeout(75_000) });
      const answer = (await response.json()) as { reference?: string; code?: string; inAccount?: boolean; pictures?: string[] };
      // A reference exists only once the database has confirmed that the enquiry is saved
      if (response.ok && answer.reference) {
        setVisit(draft.method === "appointment");
        clearDraft();
        moved.current = true;
        setInAccount(answer.inAccount === true);
        setReference(answer.reference);
        code = "";
      } else if (answer.code && answer.code in messages) code = answer.code;
      if (answer.pictures) markMissing(answer.pictures);
    } catch {
      // Timed out, offline, or an answer we could not read
    }
    setSending(false);
    if (code) showErrors({ form: messages[code] ?? "" });
  };

  /** After a step change, bring the new heading into view and to the keyboard. */
  const arrive = (heading: HTMLHeadingElement | null) => {
    if (!heading || !moved.current) return;
    moved.current = false;
    heading.focus({ preventScroll: true });
    if ((top.current?.getBoundingClientRect().top ?? 0) < 72) top.current?.scrollIntoView({ block: "start" });
  };

  if (reference) {
    return (
      <div className="grid items-center gap-x-16 gap-y-12 lg:grid-cols-12" ref={top}>
        <div className="lg:col-span-7">
          <h2 ref={arrive} tabIndex={-1} className="display-2 outline-none">We have your enquiry</h2>
          <p className="mt-5 lead">Your reference is <strong className="font-medium whitespace-nowrap">{reference}</strong>. Please note it down.</p>
          <ol className="mt-8 max-w-[56ch]">
            {stitchingPage.after.map((text) => (
              <li key={text} className="border-line border-t border-dashed py-4">{text}</li>
            ))}
          </ol>
          {visit && <p className="note mt-6 max-w-[56ch]">Your measuring appointment is a request. It is booked once we confirm the day, time and place with you.</p>}
          <p className="text-muted mt-4">This is an enquiry, not an order. You have paid nothing.</p>
          {accounts && inAccount && <TextLink href="/account" className="mt-6">Follow it in your account</TextLink>}
          {accounts && !inAccount && (
            <p className="mt-6 max-w-[56ch]">
              To see your quotation online, <Link href="/register" className="stitch-link font-medium" data-on="">create an account</Link> and add this enquiry with its reference and your mobile number.
            </p>
          )}
          {!accounts && <TextLink href="/gallery" className="mt-6">Look through the design gallery</TextLink>}
        </div>
        <div className="mx-auto w-full max-w-sm lg:col-span-5"><Emblem width={380} /></div>
      </div>
    );
  }

  const current = steps[step] ?? steps[0];
  const started = reached > 0 || Boolean(draft.name);
  const turnFrom = (sign: number) => `perspective(1400px) translateX(${sign * 70}px) rotateY(${sign * 24}deg)`;

  return (
    <div ref={top} className="grid gap-x-16 gap-y-12 lg:grid-cols-12 xl:gap-x-24">
      <div className="min-w-0 lg:col-span-7 xl:col-span-7">
        <div className="flex items-baseline justify-between gap-4">
          <p className="text-muted">Step {step + 1} of {steps.length}</p>
          {started && (
            <button
              type="button" className="text-muted min-h-11 cursor-pointer"
              onClick={() => {
                pictures.forEach((p) => removePicture(p.id));
                setErrors({});
                setDirection(-1);
                moved.current = true;
                clearDraft();
              }}
            >
              <span className="stitch-link" data-on="">Clear and start again</span>
            </button>
          )}
        </div>
        <ol className="mt-1 flex gap-1.5" aria-label="Steps">
          {steps.map((item, i) => (
            <li key={item.id} className="flex-1">
              <button
                type="button" disabled={i > reached || sending} onClick={() => goTo(i)} aria-current={i === step ? "step" : undefined}
                aria-label={`Step ${i + 1}: ${item.title}`} className="step-mark" data-done={i < step || undefined}
              />
            </li>
          ))}
        </ol>

        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (sending) return;
            if (step === LAST) void send();
            else forward();
          }}
        >
          <LazyMotion features={domAnimation} strict>
            <div className="-mx-3 overflow-x-clip px-3">
              <AnimatePresence mode="wait" initial={false} custom={direction}>
                <m.div
                  key={current.id}
                  custom={direction}
                  variants={{
                    enter: (d: number) => (reduced ? { opacity: 0 } : { opacity: 0, transform: turnFrom(d) }),
                    show: reduced ? { opacity: 1 } : { opacity: 1, transform: "perspective(1400px) translateX(0px) rotateY(0deg)", transitionEnd: { transform: "none" } },
                    leave: (d: number) => (reduced ? { opacity: 0, transition: { duration: 0.1 } } : { opacity: 0, transform: turnFrom(-d), transition: { duration: 0.18, ease: easeOut } }),
                  }}
                  initial="enter" animate="show" exit="leave"
                  transition={{ duration: reduced ? 0.15 : 0.5, ease: easeOut }}
                  className="pt-7 pb-10"
                >
                  <h2 ref={arrive} tabIndex={-1} className="display-2 mb-8 outline-none">{current.title}</h2>
                  <StepPanel step={step} form={{ draft, set, errors: shown }} pictures={pictures} open={open} saved={saved} updates={updates} onEdit={goTo} />
                </m.div>
              </AnimatePresence>
            </div>
          </LazyMotion>

          {/* Hidden from people; automated senders fill it in */}
          <div aria-hidden="true" className="absolute -left-[200vw]">
            <label>Company<input type="text" name="company" tabIndex={-1} autoComplete="off" /></label>
          </div>

          {step === LAST && !open && <Notice className="mb-6">{stitchingPage.closed}</Notice>}
          <div className="border-line flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-dashed pt-7">
            <Button type="submit" busy={sending} disabled={step === LAST && !open}>
              {step === LAST ? (sending ? "Sending…" : "Send my enquiry") : reached === LAST ? "Save and review" : "Continue"}
            </Button>
            {step > 0 && (
              <TextButton onClick={back} disabled={sending}>Back</TextButton>
            )}
            <p role="status" className="sr-only">{sending ? "Sending your enquiry" : ""}</p>
          </div>
        </form>
      </div>

      <aside aria-label="Your outfit so far" className="hidden lg:col-span-5 lg:block">
        <div className="sticky top-32"><OutfitBoard draft={draft} pictures={pictures} /></div>
      </aside>
    </div>
  );
}
