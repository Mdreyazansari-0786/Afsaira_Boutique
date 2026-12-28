"use client";

import { AnimatePresence, LazyMotion, m } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { clearDraft, saveDraft, useDraft } from "@/components/stitching/draft-store";
import { markMissing, removePicture } from "@/components/stitching/upload-pictures";
import { Emblem } from "@/components/three-d/emblem";
import { PhotoStack } from "@/components/three-d/photo-stack";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { TextButton, TextLink } from "@/components/ui/text-link";
import { asidePhotos, bookingPage, visitPhotos } from "@/content/booking";
import { garmentPhotos } from "@/content/garment-photos";
import { checkPart, parts, type BookingDraft, type Errors } from "@/lib/booking/schema";
import { clock, isVisitType, visitTypes, type VisitType } from "@/lib/booking/slots";
import { useCalm } from "@/lib/calm";
import { garmentLabel, type GarmentChoice } from "@/lib/enquiry/options";
import { BookingPart, type Idea, type Store } from "./booking-parts";

const easeOut = [0.23, 1, 0.32, 1] as const;
const LAST = parts.length - 1;
const DESIGN = 1;
const features = () => import("@/lib/motion-features").then((file) => file.default);

/** Said plainly, and never claiming more than we know. */
const messages: Record<string, string> = {
  closed: "Online booking is not switched on, so nothing was sent. Please contact us directly.",
  "too-many": "Several requests have come from this connection or mobile number. Nothing was sent. Please try again later, or contact us directly.",
  "missing-pictures": "A picture is no longer stored, so nothing was sent. Go back to your design to remove it or add it again.",
  invalid: "Some answers need another look. Nothing was sent.",
  "not-saved": "Your request was not saved. Your answers are still here, so please try again in a moment.",
  offline: "We could not confirm that your request arrived. Check your connection and press Send again. It will not be sent twice.",
};

type Known = Pick<BookingDraft, "name" | "phone" | "email" | "line1" | "line2" | "city" | "pincode">;
type Props = {
  open: boolean; accounts: boolean; updates: boolean; customer: Known | null; store: Store; areas: string; offered: VisitType[];
  garment?: GarmentChoice; girl?: boolean; idea: Idea | null; visit?: VisitType;
};

const longDay = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });

/** What has been chosen so far, in one line each. */
function Summary({ draft }: { draft: BookingDraft }) {
  const rows = [
    ["Where", isVisitType(draft.visit) && visitTypes[draft.visit].label],
    ["When", draft.date && `${longDay(draft.date)}${draft.time ? `, ${clock(draft.time)}` : ""}`],
    ["Outfit", draft.garment && (draft.garment === "other" ? draft.garmentOther : garmentLabel(draft.garment))],
  ].filter((row): row is [string, string] => Boolean(row[1]));
  if (!rows.length) return null;
  return <dl className="mt-10">{rows.map(([label, value]) => <div key={label} className="border-line grid grid-cols-[5rem_1fr] gap-4 border-t py-2.5"><dt className="text-muted">{label}</dt><dd>{value}</dd></div>)}</dl>;
}

export function BookingForm({ open, accounts, updates, customer, store, areas, offered, garment, girl, idea, visit }: Props) {
  const { draft, pictures, step, reached } = useDraft();
  const calm = useCalm();
  const [direction, setDirection] = useState<1 | -1>(1);
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<{ reference: string; inAccount: boolean; when: string } | null>(null);
  const [turn, setTurn] = useState(0);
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

  // Coming from a design or a piece in the shop. The garment then leaves the
  // address, so that reloading does not undo a change made here.
  useEffect(() => {
    if (!garment && !idea && !visit) return;
    window.history.replaceState(null, "", idea ? `?idea=${idea.id}` : window.location.pathname);
    saveDraft((saved) => ({ ...saved, draft: { ...saved.draft, ...(garment && { garment }), ...(visit && saved.draft.visit !== visit && { visit, date: "", time: "" }), ...(idea && { idea: idea.id }), wearer: girl ? "girl" : saved.draft.wearer } }));
  }, [garment, girl, idea, visit]);

  // Warn before leaving only while something is on its way
  useEffect(() => {
    if (!sending) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [sending]);

  const set = (change: Partial<BookingDraft>) => {
    saveDraft((saved) => ({ ...saved, draft: { ...saved.draft, ...change } }));
    // A message goes away once its answer changes
    setErrors((now) => {
      const next = { ...now };
      for (const key of [...Object.keys(change), "form"]) delete next[key];
      return next;
    });
  };
  // Once the failed picture is stored or removed, its message has no reason to stay
  const shown = pictures.some((p) => p.state === "failed") ? errors : { ...errors, pictures: "" };

  const showErrors = (found: Errors) => {
    setErrors(found);
    requestAnimationFrame(() => {
      const first = top.current?.querySelector<HTMLElement>("[aria-invalid], fieldset[aria-describedby], [data-invalid]");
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
  const check = (part: number) => {
    const found = checkPart(part, draft);
    if (part === DESIGN && pictures.some((p) => p.state === "failed")) found.pictures = "A picture was not uploaded. Try it again or remove it.";
    // Without free times nobody can choose one, but the form may still be looked through
    if (!open) for (const field of ["date", "time"]) delete found[field];
    return found;
  };
  const forward = () => {
    const found = check(step);
    if (Object.keys(found).length) return showErrors(found);
    goTo(step + 1);
  };

  const send = async () => {
    const early = parts.slice(0, LAST).findIndex((_, i) => Object.keys(check(i)).length > 0);
    const found = check(LAST);
    if (early >= 0) found.form = `Something is missing under “${parts[early]?.title}”. Go back to finish it.`;
    else if (pictures.some((p) => p.state !== "stored")) found.form = "A picture is still uploading. Wait a moment, then press Send again.";
    if (Object.keys(found).length) return showErrors(found);

    // The same content keeps the same id, so trying again cannot book twice
    const content = JSON.stringify(draft);
    if (attempt.current?.content !== content) attempt.current = { id: crypto.randomUUID(), content };
    const company = top.current?.querySelector<HTMLInputElement>("[name=company]")?.value ?? "";
    setSending(true);
    setErrors({});
    let code = "offline";
    let marked: Errors = {};
    try {
      const response = await fetch("/api/booking", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(60_000), body: JSON.stringify({ id: attempt.current.id, company, answers: draft }),
      });
      const answer = (await response.json()) as { reference?: string; code?: string; inAccount?: boolean; pictures?: string[]; errors?: Errors };
      // A reference exists only once the database has confirmed that the request is saved
      if (response.ok && answer.reference) {
        moved.current = true;
        setDone({ reference: answer.reference, inAccount: answer.inAccount === true, when: `${longDay(draft.date)} at ${clock(draft.time)}` });
        clearDraft();
        code = "";
      } else if (answer.code) code = answer.code;
      if (answer.pictures) markMissing(answer.pictures);
      marked = answer.errors ?? {};
    } catch {
      // Timed out, offline, or an answer we could not read
    }
    setSending(false);
    if (!code) return;
    if (code === "slot-taken") {
      set({ time: "" });
      setTurn((n) => n + 1);
      goTo(0);
      return setErrors({ form: "This time has just been taken. Nothing was sent. Please choose another one." });
    }
    // The answer that needs another look may be on an earlier part
    const part = parts.findIndex((_, i) => i === 0 && (marked.pincode || marked.date || marked.time));
    if (part >= 0) goTo(part);
    showErrors({ ...marked, form: messages[code] ?? messages["not-saved"] ?? "" });
  };

  /** After a change of part, bring the new heading into view and to the keyboard. */
  const arrive = (heading: HTMLHeadingElement | null) => {
    if (!heading || !moved.current) return;
    moved.current = false;
    heading.focus({ preventScroll: true });
    if ((top.current?.getBoundingClientRect().top ?? 0) < 72) top.current?.scrollIntoView({ block: "start" });
  };

  if (done) {
    return (
      <div ref={top} className="grid scroll-mt-28 items-center gap-x-16 gap-y-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 ref={arrive} tabIndex={-1} className="display-2 outline-none">We have your request</h2>
          <p className="mt-5 lead">You asked for {done.when}. This is not confirmed yet: we look at it and confirm the time, or propose another one.</p>
          <p className="mt-5">Your reference is <strong className="font-medium whitespace-nowrap">{done.reference}</strong>. Please note it down. With it and your mobile number you can see the answer under <Link href="/track-order" className="stitch-link font-medium" data-on="">order tracking</Link>.</p>
          <div className="mt-8 flex flex-wrap gap-x-8">
            {accounts && done.inAccount && <TextLink href="/account/appointments">See it in your account</TextLink>}
            <TextLink href="/gallery">Look through the gallery</TextLink>
          </div>
        </div>
        <div className="mx-auto w-full max-w-sm lg:col-span-5"><Emblem width={380} /></div>
      </div>
    );
  }

  const current = parts[step] ?? parts[0];
  const slide = (sign: number) => `translateX(${sign * 48}px)`;
  const lead = isVisitType(draft.visit) ? visitPhotos[draft.visit] : asidePhotos[0];
  const chosen = garmentPhotos[draft.garment as GarmentChoice];
  /** What was chosen in front, and never the same photograph twice. */
  const stack = [chosen ?? lead, lead, asidePhotos[1], asidePhotos[0], asidePhotos[2]].filter((photo, i, all) => all.findIndex((other) => other.image === photo.image) === i);

  return (
    <div ref={top} className="grid scroll-mt-28 gap-x-16 gap-y-12 lg:grid-cols-12 xl:gap-x-24">
      <div className="min-w-0 lg:col-span-7 xl:col-span-8">
        <ol className="booking-parts" aria-label="Parts of the form">
          {parts.map((item, i) => (
            <li key={item.id}>
              <button type="button" disabled={i > reached || sending} onClick={() => goTo(i)} aria-current={i === step ? "step" : undefined} data-done={i < step || undefined}>
                <span aria-hidden="true">{i + 1}</span>{item.title}
              </button>
            </li>
          ))}
        </ol>
        {step === 0 && errors.form && <Notice className="mt-8"><span role="alert">{errors.form}</span></Notice>}

        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (sending) return;
            if (step === LAST) void send();
            else forward();
          }}
        >
          <LazyMotion features={features} strict>
            <div className="-mx-3 overflow-x-clip px-3">
              <AnimatePresence mode="wait" initial={false} custom={direction}>
                <m.div
                  key={current.id} custom={direction} className="pt-9 pb-10" initial="enter" animate="show" exit="leave"
                  variants={{
                    enter: (d: number) => (calm ? { opacity: 0 } : { opacity: 0, transform: slide(d) }),
                    show: calm ? { opacity: 1 } : { opacity: 1, transform: "translateX(0px)", transitionEnd: { transform: "none" } },
                    leave: (d: number) => ({ opacity: 0, ...(!calm && { transform: slide(-d / 2) }), transition: { duration: 0.15, ease: easeOut } }),
                  }}
                  transition={{ duration: calm ? 0.15 : 0.35, ease: easeOut }}
                >
                  <h2 ref={arrive} tabIndex={-1} className="display-2 mb-8 outline-none">{current.title}</h2>
                  <BookingPart part={step} form={{ draft, set, errors: shown }} pictures={pictures} open={open} updates={updates} store={store} areas={areas} offered={offered} idea={idea} turn={turn} />
                </m.div>
              </AnimatePresence>
            </div>
          </LazyMotion>

          {/* Hidden from people; automated senders fill it in */}
          <div aria-hidden="true" className="absolute -left-[200vw]"><label>Company<input type="text" name="company" tabIndex={-1} autoComplete="off" /></label></div>

          {step === LAST && <Summary draft={draft} />}
          {step === LAST && !open && <Notice className="mt-8">{bookingPage.closed}</Notice>}
          <div className="border-line mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 border-t pt-7">
            <Button type="submit" busy={sending} disabled={step === LAST && !open}>{step === LAST ? (sending ? "Sending…" : "Send my request") : "Continue"}</Button>
            {step > 0 && <TextButton onClick={() => goTo(step - 1)} disabled={sending}>Back</TextButton>}
            {(reached > 0 || draft.visit) && (
              <TextButton
                className="text-muted sm:ml-auto" disabled={sending}
                onClick={() => {
                  pictures.forEach((p) => removePicture(p.id));
                  setErrors({});
                  setDirection(-1);
                  moved.current = true;
                  clearDraft();
                }}
              >Start again</TextButton>
            )}
          </div>
          {step === LAST && <p className="text-muted caption mt-3">This is a request. You pay nothing now, and the time counts once we have confirmed it.</p>}
          <div role="alert">{step > 0 && errors.form && <p className="text-problem mt-3 font-medium">{errors.form}</p>}</div>
        </form>
      </div>

      <aside aria-label="Your appointment so far" className="hidden lg:col-span-5 lg:block xl:col-span-4">
        <div className="sticky top-32">
          <PhotoStack photos={stack} sizes="28vw" className="w-full max-w-sm" />
          {step < LAST && <Summary draft={draft} />}
        </div>
      </aside>
    </div>
  );
}
