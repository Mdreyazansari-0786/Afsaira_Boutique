"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { MessagePage } from "@/components/layout/message-page";

type Props = { error: Error & { digest?: string }; reset: () => void };

export default function ErrorPage({ error, reset }: Props) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <MessagePage title="This page did not load" message="Something went wrong on our side. Please try again.">
      <Button onClick={reset} className="mt-10 self-start">Try again</Button>
    </MessagePage>
  );
}
