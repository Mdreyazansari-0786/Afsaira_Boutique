"use client";

import Link from "next/link";
import { useState } from "react";
import { Emblem } from "@/components/three-d/emblem";
import { ButtonLink } from "@/components/ui/button";
import { Cloth } from "@/components/ui/cloth";
import { TextLink } from "@/components/ui/text-link";
import { clock } from "@/shared/booking/slots";

export type Sent = { reference: string; inAccount: boolean; date: string; time: string; where: string; outfit: string };

const part = (date: string, options: Intl.DateTimeFormatOptions) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", ...options });

/** After the server has saved a request: what was asked for, as an invitation card, and where to follow it. */
export function RequestSent({ sent, account, heading }: { sent: Sent; account: boolean; heading: React.Ref<HTMLHeadingElement> }) {
  const [copied, setCopied] = useState(false);
  const copy = () => void navigator.clipboard?.writeText(sent.reference).then(() => setCopied(true), () => {});
  return (
    <div className="sent">
      <div className="sent-words">
        <h2 ref={heading} tabIndex={-1} className="display-2 outline-none">We have your request</h2>
        <p className="lead mt-5 max-w-[40ch]">Your time is not confirmed yet. We look at it ourselves, then confirm it or propose another one.</p>
        <p className="mt-5 max-w-[52ch]">Please keep your reference. With it and your mobile number you can see our answer under <Link href="/track-order" className="stitch-link font-medium" data-on="">order tracking</Link>.</p>
        <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4">
          {account && sent.inAccount ? <ButtonLink href="/account/appointments">See it in your account</ButtonLink> : <ButtonLink href="/track-order">Track your request</ButtonLink>}
          <TextLink href="/shop">Browse ready to wear</TextLink>
        </div>
      </div>

      <div className="sent-stage">
        <div data-tilt="card" className="invite on-wine">
          <Cloth kind="silk" />
          <div className="invite-emblem"><Emblem width={132} /></div>
          <p className="invite-day">{part(sent.date, { weekday: "long" })}</p>
          <p className="invite-date">{part(sent.date, { day: "numeric", month: "long" })}</p>
          <p className="invite-time">{clock(sent.time)}</p>
          <dl className="invite-facts">
            <div><dt>Where</dt><dd>{sent.where}</dd></div>
            <div><dt>Outfit</dt><dd>{sent.outfit}</dd></div>
            <div><dt>Status</dt><dd>Waiting for our answer</dd></div>
          </dl>
          <div className="invite-stub">
            <div><p className="caption text-muted">Your reference</p><p className="invite-reference">{sent.reference}</p></div>
            <button type="button" onClick={copy} className="invite-copy"><span aria-live="polite">{copied ? "Copied" : "Copy"}</span></button>
          </div>
        </div>
      </div>
    </div>
  );
}
