"use client";

import Link from "next/link";
import { useState } from "react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { SplitPage } from "@/components/layout/split-page";
import { ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { TextButton } from "@/components/ui/text-link";
import { PhotoStack, type StackPhoto } from "@/components/three-d/photo-stack";
import { StageFlow } from "@/components/three-d/stage-flow";
import { Visit } from "@/components/booking/visit-answers";
import { visitCard } from "@/lib/booking/words";
import { garmentPhotos } from "@/content/garment-photos";
import type { GarmentChoice } from "@/shared/enquiry/options";
import { isStage } from "@/shared/orders/stages";
import type { Tracking } from "@/lib/api/contract";
import { LookupForm } from "./lookup-form";
import { send } from "./send";

const day = (value: string) =>
  new Date(value.length === 10 ? `${value}T00:00:00+05:30` : value).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "long", year: "numeric" });

const crumbs = <Breadcrumbs trail={[{ label: "Order Tracking", href: "/track-order" }]} />;

export function Tracker({ photos }: { photos: [StackPhoto, StackPhoto, StackPhoto] }) {
  const [found, setFound] = useState<Tracking | null>(null);
  const [who, setWho] = useState({ reference: "", phone: "" });
  const again = async () => {
    const result = await send("/track", "POST", who);
    if (result.ok) setFound(result.data.tracking as Tracking);
  };

  if (found) {
    const { order } = found;
    return (
      <div className="wrap pt-28 pb-section">
        {crumbs}
        <h1 ref={(heading) => heading?.focus()} tabIndex={-1} className="display-2 mt-8 outline-none lg:mt-12">{found.garment}: {found.label}</h1>
        <p className="mt-4 max-w-[52ch] lead">{found.text}</p>
        {found.needsAnswer && <p className="mt-3"><Link href="/account" className="stitch-link font-medium" data-on="">{found.needsAnswer === "question" ? "Sign in to read our question and answer it" : "Sign in to see the quotation and answer it"}</Link></p>}
        <p className="text-muted mt-3">{found.reference}{order && order.stage !== "delivered" && order.stage !== "cancelled" && order.expectedBy && `, ready by about ${day(order.expectedBy)}`}</p>
        {found.visit && <section className="mt-10 max-w-4xl"><h2 className="display-3 mb-5">Your appointment</h2><Visit visit={visitCard(found.visit)} who={who} onSaved={() => void again()} /></section>}
        {order ? (
          <div className="mt-10"><StageFlow steps={order.steps.map((s) => ({ ...s, date: s.at && day(s.at) }))} current={isStage(order.stage) ? order.stage : null} /></div>
        ) : (
          <PhotoStack photos={[garmentPhotos[found.garmentType as GarmentChoice] ?? garmentPhotos.other, ...photos.slice(1)]} sizes="80vw" className="mt-12 w-full max-w-sm" />
        )}
        <div className="border-line mt-12 flex flex-wrap items-center gap-x-8 gap-y-3 border-t pt-8">
          <ButtonLink href="/contact">Ask about this order</ButtonLink>
          <TextButton onClick={() => setFound(null)}>Look up another</TextButton>
        </div>
      </div>
    );
  }
  return (
    <SplitPage photo={photos[0]} detail={photos[1]} phone="band">
      {crumbs}
      <div className="mt-8 max-w-xl lg:my-auto lg:w-full lg:py-8">
        <h1 className="display-2">Order tracking</h1>
        <p className="lead mt-4 mb-9 max-w-[44ch]">You need your reference and the mobile number you gave us.</p>
        <LookupForm purpose="track" onFound={(tracking, values) => { setWho(values); setFound(tracking); }} />
        <p className="border-line mt-9 border-t pt-6">Have an account? <Link href="/account" className="stitch-link font-medium" data-on="">See everything there</Link></p>
        <noscript><Notice className="mt-6">Tracking needs JavaScript. You can also <a href="/contact" className="stitch-link" data-on="">contact us</a>.</Notice></noscript>
      </div>
    </SplitPage>
  );
}
