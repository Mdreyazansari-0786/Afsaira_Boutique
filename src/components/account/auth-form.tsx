"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { z } from "zod";
import { Field, Problem } from "@/components/ui/field";
import type { SignInConfig } from "@/lib/server/services";
import { explain, focusFirstError, send } from "./send";

type Mode = "sign-in" | "register" | "reset";
const buttons: Record<Mode, [string, string]> = {
  "sign-in": ["Sign in", "Signing in…"],
  register: ["Create my account", "Creating your account…"],
  reset: ["Email me a link", "Sending…"],
};

const wrongPair = "The email or password is not right.";
const firebaseMessages: Record<string, string> = {
  "auth/invalid-credential": wrongPair,
  "auth/invalid-login-credentials": wrongPair,
  "auth/wrong-password": wrongPair,
  "auth/user-not-found": wrongPair,
  "auth/user-disabled": "This account is blocked. Please contact us.",
  "auth/email-already-in-use": "There is already an account with this email. Sign in, or reset your password.",
  "auth/weak-password": "Choose a longer password that is harder to guess.",
  "auth/password-does-not-meet-requirements": "Choose a longer password that is harder to guess.",
  "auth/too-many-requests": "Too many tries. Wait a few minutes, or reset your password.",
  "auth/network-request-failed": "We could not reach the sign-in service. Check your connection and try again.",
};

export function AuthForm({ mode, config, next }: { mode: Mode; config: SignInConfig; next: string }) {
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [agreed, setAgreed] = useState(false);
  const [visible, setVisible] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const form = useRef<HTMLFormElement>(null);

  const field = (name: keyof typeof values) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (value: string) => {
      setValues((now) => ({ ...now, [name]: value }));
      setErrors((now) => ({ ...now, [name]: "", form: "" }));
    },
  });

  const check = () => {
    const found: Record<string, string> = {};
    if (mode === "register" && values.name.trim().length < 2) found.name = "Enter your name.";
    if (!z.email().safeParse(values.email.trim()).success) found.email = "Enter your email address.";
    if (mode === "sign-in" && !values.password) found.password = "Enter your password.";
    if (mode === "register" && values.password.length < 8) found.password = "Use at least 8 characters.";
    if (mode === "register" && !agreed) found.agreed = "Please confirm this to create an account.";
    return found;
  };

  const submit = async () => {
    const found = check();
    if (Object.keys(found).length) {
      setErrors(found);
      return focusFirstError(form.current);
    }
    setErrors({});
    setBusy(true);
    const email = values.email.trim();
    let problem: string;
    try {
      const firebase = await import("./firebase-sign-in");
      if (mode === "reset") {
        await firebase.sendReset(config, email);
        setSentTo(email);
        return setBusy(false);
      }
      const idToken = await firebase[mode === "register" ? "register" : "signIn"](config, email, values.password);
      const result = await send("/api/session", "POST", mode === "register" ? { idToken, name: values.name.trim() } : { idToken });
      // A full page load, so nothing from before signing in is shown again
      if (result.ok) return window.location.assign(next);
      problem = mode === "register" ? "Your account was created, but signing in did not finish. Please sign in." : explain(result.code);
    } catch (error) {
      const code = (error as { code?: string }).code ?? "";
      if (mode === "reset" && code === "auth/user-not-found") {
        // Same answer as for a real account, so nobody can test who has one
        setSentTo(email);
        return setBusy(false);
      }
      problem = firebaseMessages[code] ?? "Something went wrong. Please try again in a moment.";
    }
    setBusy(false);
    setErrors({ form: problem });
  };

  if (sentTo) {
    return (
      <div role="status">
        <p className="lg:text-lg">If there is an account for <strong className="font-medium break-words">{sentTo}</strong>, a link to choose a new password is on its way.</p>
        <p className="text-muted mt-3">It can take a few minutes. Look in your spam folder too.</p>
        <p className="mt-8"><Link href="/login" className="stitch-link" data-on="">Back to sign in</Link></p>
      </div>
    );
  }

  return (
    <form
      ref={form} noValidate method="post"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) void submit();
      }}
      className="grid gap-6"
    >
      {mode === "register" && <Field {...field("name")} label="Your name" autoComplete="name" maxLength={80} />}
      <Field {...field("email")} label="Email" type="email" inputMode="email" autoComplete={mode === "sign-in" ? "username" : "email"} maxLength={120} />
      {mode !== "reset" && (
        <div>
          <Field
            {...field("password")} label="Password" hint={mode === "register" ? "At least 8 characters." : undefined}
            type={visible ? "text" : "password"} autoComplete={mode === "register" ? "new-password" : "current-password"} maxLength={200}
          />
          <div className="mt-1 flex flex-wrap justify-between gap-x-6">
            <button type="button" aria-pressed={visible} onClick={() => setVisible(!visible)} className="min-h-11 cursor-pointer text-[0.9375rem]">
              <span className="stitch-link" data-on="">{visible ? "Hide password" : "Show password"}</span>
            </button>
            {mode === "sign-in" && (
              <Link href="/forgot-password" className="flex min-h-11 items-center text-[0.9375rem]"><span className="stitch-link" data-on="">Forgot your password?</span></Link>
            )}
          </div>
        </div>
      )}
      {mode === "register" && (
        <div>
          <label className="flex cursor-pointer gap-3.5">
            <input
              type="checkbox" className="tick mt-0.5" checked={agreed} aria-invalid={errors.agreed ? true : undefined}
              aria-describedby={errors.agreed ? "agreed-error" : undefined}
              onChange={(event) => {
                setAgreed(event.target.checked);
                setErrors((now) => ({ ...now, agreed: "" }));
              }}
            />
            <span>
              I am 18 or older, and I agree to AFSAIRA keeping these details for my account, as the{" "}
              <Link href="/privacy" target="_blank" className="underline underline-offset-4">Privacy Policy<span className="sr-only"> (opens in a new tab)</span></Link> explains.
            </span>
          </label>
          <Problem name="agreed" message={errors.agreed} />
        </div>
      )}
      <div>
        <button type="submit" disabled={busy} className="btn cursor-pointer disabled:cursor-wait disabled:opacity-60">{buttons[mode][busy ? 1 : 0]}</button>
        <div role="alert"><Problem name="form" message={errors.form} /></div>
      </div>
    </form>
  );
}
