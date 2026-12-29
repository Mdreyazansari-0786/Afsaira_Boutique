"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { MessagePage } from "@/components/layout/message-page";
import { Notice } from "@/components/ui/notice";

type Props = { error: Error & { digest?: string }; reset: () => void };

export default function ErrorPage({ error, reset }: Props) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // The code comes from lib/api/server.ts and also survives where the message is hidden
  const away = error.digest === "server-away";
  return (
    <MessagePage
      title={away ? "Our server is not answering" : "This page did not load"}
      message={away ? "Nothing you entered was sent, and nothing is lost. Please try again in a minute." : "Something went wrong on our side. Please try again."}
    >
      {away && process.env.NODE_ENV === "development" && (
        <Notice className="mt-8 max-w-[52ch]">For the developer: the website runs, but the AFSAIRA server does not. Open a second terminal in <code>afsaira/backend</code> and start it with <code>npm run dev</code>.</Notice>
      )}
      {/* The page is asked for again as a whole, because its data comes from the server */}
      <Button onClick={() => { reset(); window.location.reload(); }} className="mt-10 self-start">Try again</Button>
    </MessagePage>
  );
}
