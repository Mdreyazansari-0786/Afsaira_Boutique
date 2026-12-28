"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { explain, focusFirstError, send } from "@/components/account/send";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Checkbox, ChoiceCard, Field, Problem } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { TextButton, TextLink } from "@/components/ui/text-link";
import { Shape, Waiting } from "@/components/ui/waiting";
import type { Address } from "@/lib/orders/schema";
import { codAllowed, lineKey, paymentWays, priceLines, totals } from "@/lib/shop/bag";
import { rupees } from "@/lib/shop/product";
import { areaOf } from "@/lib/settings";
import { Sums } from "./bag-view";
import { emptyBag, useBag } from "./bag-store";
import { useShop } from "./use-shop";

const messages = {
  changed: "Something in your bag has changed. The list now shows the latest prices. Please look at it once more before you order.",
  "sold-out": "Somebody was faster: a piece in your bag has just sold out. Please check your bag.",
  unverified: "To pay on delivery, first confirm your email with the link we sent you. You can ask for a new one in your account.",
  "no-delivery": "We do not deliver to this PIN code yet.",
  "no-cod": "Cash on delivery is not possible for this order. Please pay online.",
  "no-online": "Online payment is not available at the moment.",
  "too-many": "You have placed several orders in a short time. Please wait an hour, or contact us.",
  closed: "Online orders are closed at the moment. Your bag stays here.",
};

type Props = { address: Address; customer: { email: string; emailVerified: boolean } };

/** Where it goes, how it is paid, and the order itself. The server works out the price again. */
export function CheckoutForm({ address: first, customer }: Props) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const id = useRef("");
  const lines = useBag();
  const shop = useShop(lines.map((line) => line.product));
  const [address, setAddress] = useState(first);
  const [payBy, setPayBy] = useState<"" | "online" | "cod">("");
  const [note, setNote] = useState("");
  const [updates, setUpdates] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"" | "busy" | "placed">("");

  if (state === "placed") return <p role="status" className="lead">Your order is saved. Opening it…</p>;
  if (!lines.length) return <EmptyState title="Your bag is empty" text="Choose something first, then come back here."><ButtonLink href="/shop">Explore the shop</ButtonLink></EmptyState>;
  if (shop.state === "loading") return <Waiting label="Loading your bag"><div className="grid gap-6 lg:max-w-2xl"><Shape className="h-14" /><Shape className="h-14" /><Shape className="h-40" /></div></Waiting>;
  const { terms } = shop;
  if (!terms) return <Notice>We could not reach the shop just now. Nothing was ordered. <TextButton onClick={shop.reload}>Try again</TextButton></Notice>;
  if (!terms.open) return <Notice>Online orders are not open yet. Your bag stays on this device. <TextLink href="/contact">Ask us about a piece</TextLink></Notice>;

  const priced = priceLines(lines, shop.products);
  const sum = totals(priced, terms);
  const trouble = priced.some((line) => line.trouble);
  const cash = codAllowed(terms, sum.total);
  const ways = (["online", "cod"] as const).filter((way) => (way === "online" ? terms.online : terms.cod));
  const chosen = payBy && (payBy === "online" || cash) ? payBy : ways.length === 1 && (ways[0] === "online" || cash) ? (ways[0] ?? "") : "";
  const outside = !terms.everywhere && /^[1-9]\d{5}$/.test(address.pincode.trim()) && !areaOf(terms.areas, address.pincode.trim());

  const field = (name: keyof Address) => ({
    name: `address.${name}`, value: address[name],
    error: errors[`address.${name}`] || (name === "pincode" && outside ? messages["no-delivery"] : ""),
    onChange: (value: string) => {
      setAddress((now) => ({ ...now, [name]: value }));
      setErrors((now) => ({ ...now, [`address.${name}`]: "", form: "" }));
    },
  });

  const order = async () => {
    if (state) return;
    // Everything that is still empty, at once. The server checks the rest.
    const empty: Record<string, string> = {};
    for (const name of ["name", "phone", "line1", "city", "state", "pincode"] as const) if (!address[name].trim()) empty[`address.${name}`] = "Please fill this in.";
    if (!chosen) empty.payBy = "Choose how you would like to pay.";
    if (!agreed) empty.agreed = "Please agree before you order.";
    if (!chosen || Object.keys(empty).length) {
      setErrors(empty);
      return focusFirstError(form.current);
    }
    setState("busy");
    setErrors({});
    // The same id until something is really different, so that a lost answer never makes two orders
    id.current ||= crypto.randomUUID();
    const result = await send("/api/checkout", "POST", {
      id: id.current, lines: lines.map(({ product, size, colour, quantity }) => ({ product, size, colour, quantity })), seen: sum.total, payBy: chosen, address, note, updates, agreed,
    });
    if (result.ok) {
      setState("placed");
      emptyBag();
      router.push(`/account/orders/${result.data.order as string}`);
      return;
    }
    setState("");
    if (result.code !== "offline") id.current = "";
    if (result.code === "changed" || result.code === "sold-out" || result.code === "no-cod") shop.reload();
    setErrors({ ...result.errors, ...(result.code === "no-delivery" && { "address.pincode": messages["no-delivery"] }), form: explain(result.code, messages) });
    focusFirstError(form.current);
  };

  return (
    <form
      ref={form} noValidate className="grid gap-x-column gap-y-14 lg:grid-cols-12"
      onSubmit={(event) => {
        event.preventDefault();
        void order();
      }}
    >
      <div className="grid content-start gap-14 lg:col-span-7">
        <section>
          <h2 className="display-3">Where should it go?</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <Field {...field("name")} label="Name" autoComplete="shipping name" maxLength={80} />
            <Field {...field("phone")} label="Mobile number" type="tel" inputMode="tel" autoComplete="shipping tel" maxLength={20} />
            <Field {...field("line1")} label="House number and street" autoComplete="shipping address-line1" maxLength={120} className="sm:col-span-2" />
            <Field {...field("line2")} label="Area or landmark" optional autoComplete="shipping address-line2" maxLength={120} className="sm:col-span-2" />
            <Field {...field("city")} label="City or town" autoComplete="shipping address-level2" maxLength={60} />
            <Field {...field("state")} label="State" autoComplete="shipping address-level1" maxLength={60} />
            <Field {...field("pincode")} label="PIN code" inputMode="numeric" autoComplete="shipping postal-code" maxLength={6} hint={terms.everywhere ? undefined : `We deliver to ${terms.areas.map((a) => a.name).join(", ")}.`} />
            <Field name="note" label="Note for us" optional value={note} maxLength={500} error={errors.note} onChange={setNote} className="sm:col-span-2" rows={3} />
          </div>
        </section>

        <section>
          <fieldset aria-describedby={errors.payBy ? "payBy-error" : undefined}>
            <legend className="display-3 font-serif">How would you like to pay?</legend>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {ways.map((way) => (way === "online" || cash) && <ChoiceCard key={way} name="payBy" value={way} checked={chosen === way} invalid={Boolean(errors.payBy)} onChange={() => { setPayBy(way); setErrors({}); }} {...paymentWays[way]} />)}
            </div>
            <Problem name="payBy" message={errors.payBy} />
            {terms.cod && !cash && terms.codMost !== null && <p className="text-muted caption mt-3">Cash on delivery is possible up to {rupees(terms.codMost)}.</p>}
            {chosen === "cod" && !customer.emailVerified && <Notice className="mt-5">{messages.unverified} <TextLink href="/account">Open your account</TextLink></Notice>}
            {terms.test && chosen === "online" && <Notice className="mt-5">Test mode. No real money moves, and only Razorpay&apos;s test cards work.</Notice>}
          </fieldset>
        </section>
      </div>

      <aside className="lg:col-span-4 lg:col-start-9">
        <div className="lg:sticky lg:top-28">
          <h2 className="display-3">Your order</h2>
          <ul className="mt-5">
            {priced.map((line) => (
              <li key={lineKey(line)} className="border-line flex justify-between gap-5 border-t py-3">
                <span>{line.quantity} × {line.item?.name ?? "A piece that has gone"}<span className="text-muted caption block">{[line.size, line.item?.colours.find((c) => c.id === line.colour)?.name].filter(Boolean).join(", ")}</span></span>
                <span className={line.trouble ? "text-problem" : "tabular-nums"}>{line.trouble ? "Not available" : rupees(line.amount)}</span>
              </li>
            ))}
          </ul>
          <Sums {...sum} terms={terms} />
          <TextLink href="/bag" className="mt-2">Change the bag</TextLink>
          <div className="mt-6 grid gap-5">
            <Checkbox name="updates" checked={updates} onChange={setUpdates}>Also send me updates about this order on WhatsApp.</Checkbox>
            <Checkbox name="agreed" checked={agreed} error={errors.agreed} onChange={(on) => { setAgreed(on); setErrors((now) => ({ ...now, agreed: "", form: "" })); }}>
              I agree to the <Link href="/terms" target="_blank" className="underline underline-offset-4">Terms<span className="sr-only"> (opens in a new tab)</span></Link> and the <Link href="/refunds" target="_blank" className="underline underline-offset-4">Cancellation and Refund Policy<span className="sr-only"> (opens in a new tab)</span></Link>.
            </Checkbox>
          </div>
          <Button type="submit" busy={state === "busy"} disabled={trouble || (chosen === "cod" && !customer.emailVerified)} className="mt-7 w-full">
            {state === "busy" ? "Saving your order…" : `${chosen === "online" ? "Order and pay" : "Order for"} ${rupees(sum.total)}`}
          </Button>
          {chosen && <p className="text-muted caption mt-3">{chosen === "cod" ? "You pay the courier when the parcel arrives." : "The next page opens the payment. Your order counts once our server has the money."}</p>}
          {trouble && <Notice className="mt-5">Some pieces cannot be ordered any more. Please change your bag first.</Notice>}
          <div role="alert"><Problem name="form" message={errors.form} /></div>
        </div>
      </aside>
    </form>
  );
}
