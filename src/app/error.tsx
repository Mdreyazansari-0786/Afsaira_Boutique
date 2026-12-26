"use client";

import { useEffect } from "react";
import { MessagePage } from "@/components/layout/message-page";

type Props = { error: Error & { digest?: string }; reset: () => void };

export default function ErrorPage({ error, reset }: Props) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <MessagePage title="This page did not load" message="Something went wrong on our side. Please try again.">
      <button type="button" onClick={reset} className="btn mt-10 cursor-pointer self-start">Try again</button>
    </MessagePage>
  );
}
