"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { bodoni, instrument } from "./fonts";
import "./globals.css";

type Props = { error: Error & { digest?: string }; reset: () => void };

/** The last resort, for when even the header and footer cannot be shown. It takes the place of the whole page. */
export default function GlobalError({ error, reset }: Props) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en-IN" className={`${bodoni.variable} ${instrument.variable}`}>
      <body>
        <title>This page did not load | AFSAIRA</title>
        <main className="wrap flex min-h-svh flex-col justify-center py-16">
          <p className="font-serif text-2xl tracking-widest">AFSAIRA</p>
          <h1 className="display-2 mt-8">This page did not load</h1>
          <p className="lead mt-6 max-w-[42ch]">Something went wrong on our side. Please try again.</p>
          <Button onClick={reset} className="mt-10 self-start">Try again</Button>
        </main>
      </body>
    </html>
  );
}
