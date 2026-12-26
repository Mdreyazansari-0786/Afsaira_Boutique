"use client";

import Link from "next/link";
import { useState } from "react";
import { PhotoStack, type StackPhoto } from "@/components/three-d/photo-stack";
import { StageFlow } from "@/components/three-d/stage-flow";
import { garmentPhotos } from "@/content/garment-photos";
import type { GarmentChoice } from "@/lib/enquiry/options";
import { isStage } from "@/lib/orders/stages";
import type { Tracking } from "@/lib/server/orders";
import { LookupForm } from "./lookup-form";

const day = (value: string) =>
  new Date(value.length === 10 ? `${value}T00:00:00+05:30` : value).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "long", year: "numeric" });

export function Tracker({ photos }: { photos: StackPhoto[] }) {
  const [found, setFound] = useState<Tracking | null>(null);

  if (found) {
    const { order } = found;
    return (
      <div>
        <h2 ref={(heading) => heading?.focus()} tabIndex={-1} className="display-2 outline-none">{found.garment}: {found.label}</h2>
        <p className="mt-4 max-w-[52ch] lg:text-lg">{found.text}</p>
        {found.needsAnswer && <p className="mt-3"><Link href="/account" className="stitch-link font-medium" data-on="">Sign in to see the quotation and answer it</Link></p>}
        <p className="text-muted mt-3">{found.reference}{order && order.stage !== "delivered" && order.stage !== "cancelled" && `, ready by about ${day(order.expectedBy)}`}</p>
        {order ? (
          <div className="mt-10"><StageFlow steps={order.steps.map((s) => ({ ...s, date: s.at && day(s.at) }))} current={isStage(order.stage) ? order.stage : null} /></div>
        ) : (
          <PhotoStack photos={[garmentPhotos[found.garmentType as GarmentChoice] ?? garmentPhotos.other, ...photos.slice(1)]} sizes="80vw" className="mt-12 w-full max-w-sm" />
        )}
        <button type="button" onClick={() => setFound(null)} className="mt-10 min-h-11 cursor-pointer font-medium"><span className="stitch-link" data-on="">Look up another</span></button>
      </div>
    );
  }
  return (
    <div className="grid items-start gap-x-16 gap-y-14 lg:grid-cols-12">
      <div className="max-w-xl lg:col-span-6">
        <LookupForm purpose="track" onFound={setFound} />
        <p className="border-line mt-9 border-t border-dashed pt-6">Have an account? <Link href="/account" className="stitch-link font-medium" data-on="">See everything there</Link></p>
      </div>
      <PhotoStack photos={photos} sizes="32vw" className="mx-auto -mt-24 w-full max-w-md max-lg:hidden lg:col-span-5 lg:col-start-8" />
    </div>
  );
}
