"use client";

import { useState } from "react";
import { explain, send } from "./send";

export function VerifyNotice({ email }: { email: string }) {
  const [state, setState] = useState<"" | "busy" | "sent">("");
  const [problem, setProblem] = useState("");
  return (
    <div className="note mt-10">
      <p>
        <strong className="font-medium">Please confirm your email.</strong> Open the link we sent to <span className="break-words">{email}</span>, then reload this page. You need this before you can approve a quotation.
      </p>
      {state === "sent" ? (
        <p role="status" className="mt-2">We sent it again. Look in your spam folder too.</p>
      ) : (
        <button
          type="button" disabled={state === "busy"} className="mt-1 min-h-11 cursor-pointer"
          onClick={async () => {
            setState("busy");
            setProblem("");
            const result = await send("/api/account/verify-email", "POST", {});
            if (result.ok && result.data.verified) return window.location.reload();
            setState(result.ok ? "sent" : "");
            if (!result.ok) setProblem(explain(result.code, { failed: "The email could not be sent. Please try again in a few minutes." }));
          }}
        >
          <span className="stitch-link" data-on="">Send it again</span>
        </button>
      )}
      <p role="alert" className="text-problem empty:hidden">{problem}</p>
    </div>
  );
}
