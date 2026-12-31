"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { HeartIcon } from "@/components/ui/icons";
import { onWished, type Wished } from "./bag-store";

const STAYS = 5000;

/** Says that a piece was kept, and leads to the wishlist. It leaves by itself. */
export function WishToast() {
  const [wished, setWished] = useState<Wished | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let timer = 0;
    const stop = onWished((news) => {
      setWished(news);
      setOpen(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setOpen(false), STAYS);
    });
    return () => {
      stop();
      window.clearTimeout(timer);
    };
  }, []);
  return (
    <div role="status" className="toast on-wine" data-open={open || undefined} data-kept={wished?.kept || undefined} inert={!open}>
      {wished && (
        <>
          <HeartIcon className="size-5 shrink-0" />
          <p className="min-w-0 grow">{wished.kept ? `${wished.name} is in your wishlist.` : `${wished.name} was taken out of your wishlist.`}</p>
          <Link href="/wishlist" onClick={() => setOpen(false)} className="shrink-0 font-medium"><span className="stitch-link" data-on="">Open wishlist</span></Link>
        </>
      )}
    </div>
  );
}
