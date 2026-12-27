"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Notice } from "@/components/ui/notice";
import { palette } from "@/config/palette";
import { Button } from "@/components/ui/button";
import photo from "@/assets/photos/tape-hands.webp";
import type { Checkout } from "@/lib/server/payments";
import { explain, send } from "./send";

type Answer = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type Window3 = Window & { Razorpay?: new (options: Record<string, unknown>) => { open: () => void } };

/** Razorpay's own script, loaded only once someone wants to pay. */
const loadRazorpay = (src: string) =>
  new Promise<void>((resolve, reject) => {
    if ((window as Window3).Razorpay) return resolve();
    const script = Object.assign(document.createElement("script"), { src, async: true, onload: () => resolve(), onerror: () => { script.remove(); reject(new Error("not loaded")); } });
    document.head.append(script);
  });

type State = "idle" | "starting" | "open" | "asking" | "received" | "checking" | "unfinished";
const words: Partial<Record<State, { title: string; text: string }>> = {
  received: { title: "Payment received", text: "Thank you. Your order now shows it." },
  checking: { title: "Your bank is still working on it", text: "We do not have the money yet. Please do not pay again. This page shows the payment as soon as it arrives." },
  unfinished: { title: "The payment was not finished", text: "We have not received any money. You can try again. If your account shows that money left it, please wait: your bank or Razorpay tells us, or sends it back." },
};
const messages = {
  changed: "The amount has changed. This page now shows the latest. Please check it before you pay.",
  "nothing-due": "There is nothing to pay right now.",
  "not-ours": "We could not confirm this payment. Please do not pay again. Contact us and we will look it up.",
  failed: "We could not reach the payment service. No payment was started. Please try again in a minute.",
};

type Props = { order: string; amount: number | null; title: string; text: string; button: string; test: boolean;
  /** Razorpay told us earlier that the bank is still working on a payment. */
  checking: boolean;
};

/** Pays through Razorpay's own window. Card and UPI details never touch this website. */
export function PayPanel({ order, amount, title, text, button, test, checking }: Props) {
  const router = useRouter();
  const [, refresh] = useTransition();
  const [state, setState] = useState<State>(checking ? "checking" : "idle");
  const [problem, setProblem] = useState("");
  const busy = state === "starting" || state === "open" || state === "asking";

  /** Only our server says that a payment arrived. The window closing proves nothing either way. */
  const ask = async (body: Record<string, unknown>) => {
    setState("asking");
    const result = await send("/api/account/payments/confirm", "POST", body);
    const now = result.data.state;
    if (!result.ok) {
      setProblem(result.code === "not-ours" ? messages["not-ours"] : "We could not check your payment just now. If you have paid, please do not pay again. Reload this page in a minute.");
      setState("idle");
    } else setState(now === "received" || now === "none" ? "received" : now === "checking" ? "checking" : "unfinished");
    refresh(() => router.refresh());
  };

  const pay = async () => {
    setProblem("");
    setState("starting");
    const result = await send("/api/account/payments", "POST", { order, amount });
    if (!result.ok) {
      setProblem(explain(result.code, messages));
      setState("idle");
      return refresh(() => router.refresh());
    }
    if (result.data.state !== "ready") {
      setState(result.data.state as State);
      return refresh(() => router.refresh());
    }
    const checkout = result.data.checkout as Checkout;
    try {
      await loadRazorpay(checkout.script);
      const Razorpay = (window as Window3).Razorpay;
      if (!Razorpay) throw new Error("not loaded");
      let answered = false;
      new Razorpay({
        key: checkout.key, order_id: checkout.order, amount: checkout.amount, currency: "INR", name: checkout.name, description: checkout.description, image: checkout.image,
        prefill: checkout.prefill, theme: { color: palette.aubergine }, modal: { confirm_close: true, ondismiss: () => !answered && void ask({ order }) },
        handler: (answer: Answer) => {
          answered = true;
          void ask({ checkout: answer.razorpay_order_id, payment: answer.razorpay_payment_id, signature: answer.razorpay_signature });
        },
      }).open();
      setState("open");
    } catch {
      setProblem("The payment window did not open. No payment was made. Check your connection, or allow razorpay.com if you block scripts.");
      setState("idle");
    }
  };

  const shown = words[state];
  if (amount === null && !shown && !problem && !busy) return null;
  return (
    <div className="mt-12 grid max-w-4xl items-center gap-x-12 gap-y-8 sm:grid-cols-[13rem_1fr]">
      <div data-tilt="card" className="aspect-4/3 overflow-hidden sm:aspect-4/5">
        <Image src={photo} alt="" fill sizes="(min-width: 40rem) 13rem, 90vw" className="object-cover" />
      </div>
      <div>
        <h3 className="display-3">{shown?.title ?? title}</h3>
        <p className="mt-3 max-w-[52ch] lead" aria-live="polite">{shown?.text ?? text}</p>
        {test && <Notice className="mt-5 max-w-[52ch]">Test mode. No real money moves, and only Razorpay&apos;s test cards work.</Notice>}
        {amount !== null && state !== "received" && (
          <Button onClick={() => (state === "checking" ? ask({ order }) : pay())} busy={busy} className="mt-6">
            {state === "starting" ? "Opening…" : state === "open" ? "Waiting for Razorpay…" : state === "asking" ? "Checking…" : state === "checking" ? "Check again" : state === "unfinished" ? `Try again: ${button.charAt(0).toLowerCase()}${button.slice(1)}` : button}
          </Button>
        )}
        <p role="alert" className="text-problem mt-3 max-w-[52ch] font-medium empty:hidden">{problem}</p>
      </div>
    </div>
  );
}
