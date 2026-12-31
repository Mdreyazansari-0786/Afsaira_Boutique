"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { emailShape, loginShape, registerShape } from "@/shared/account";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Checkbox, Field, Problem } from "@/components/ui/field";
import { explain, focusFirstError, send } from "./send";

type Mode = "sign-in" | "admin" | "register" | "reset";
const buttons: Record<Mode, [string, string]> = {
  "sign-in": ["Sign in", "Signing in…"],
  admin: ["Sign in to admin", "Signing in…"],
  register: ["Create my account", "Creating your account…"],
  reset: ["Email me a link", "Sending…"],
};
const offline = { offline: "We could not reach the server, so nothing happened. Check your connection and try again." };

/**
 * Signing in, registering and asking for a new password. Everything goes to our
 * own server, which checks it again, saves the account and answers with a cookie
 * that scripts cannot read. Nothing about the sign-in is kept in the browser.
 */
export function AuthForm({ mode, next }: { mode: Mode; next: string }) {
  const [values, setValues] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [agreed, setAgreed] = useState(false);
  const [visible, setVisible] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState("");
  /** The password was right, but this email belongs to a customer. */
  const [outsider, setOutsider] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const registering = mode === "register";

  const field = (name: keyof typeof values) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (value: string) => {
      setValues((now) => ({ ...now, [name]: value }));
      setErrors((now) => ({ ...now, [name]: "", form: "" }));
    },
  });

  const answers = () => {
    const { email, password } = values;
    if (mode === "reset") return { shape: emailShape, body: { email } };
    if (registering) return { shape: registerShape, body: { ...values, agreed } };
    return { shape: loginShape, body: { email, password, ...(mode === "admin" && { admin: true }) } };
  };

  const submit = async () => {
    const { shape, body } = answers();
    const checked = shape.safeParse(body);
    const found: Record<string, string> = {};
    if (!checked.success) for (const issue of checked.error.issues) found[String(issue.path[0])] ??= issue.message;
    // Zod compares the two passwords only once everything else is right
    if (registering && !found.password && values.confirm !== values.password) found.confirm = values.confirm ? "The two passwords are not the same." : "Enter the password again.";
    if (Object.keys(found).length) {
      setErrors(found);
      return focusFirstError(form.current);
    }
    setErrors({});
    setOutsider("");
    setBusy(true);
    const result = await send(mode === "reset" ? "/auth/forgot-password" : registering ? "/auth/register" : "/auth/login", "POST", body);
    if (result.ok && mode === "reset") {
      setSentTo(values.email.trim());
      return setBusy(false);
    }
    // A full page load, so nothing from before signing in is shown again
    if (result.ok) return window.location.assign(registering && result.data.signedIn === false ? "/login" : next);
    setBusy(false);
    if (mode === "admin" && result.code === "not-staff") return setOutsider(values.email.trim());
    setErrors({ ...result.errors, form: explain(result, offline) });
    focusFirstError(form.current);
  };

  if (sentTo) {
    return (
      <div role="status">
        <p className="lead">If there is an account for <strong className="font-medium break-words">{sentTo}</strong>, a link to choose a new password is on its way.</p>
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
      {registering && <Field {...field("name")} label="Full name" autoComplete="name" maxLength={80} />}
      <Field {...field("email")} label="Email" type="email" inputMode="email" autoComplete={registering ? "email" : "username"} maxLength={120} />
      {registering && <Field {...field("phone")} label="Mobile number" hint="10 digits, for news about your orders and appointments." type="tel" inputMode="tel" autoComplete="tel" maxLength={20} />}
      {mode !== "reset" && (
        <div className="grid gap-6">
          <Field
            {...field("password")} label="Password" hint={registering ? "At least 8 characters, with letters and a number or a sign." : undefined}
            type={visible ? "text" : "password"} autoComplete={registering ? "new-password" : "current-password"} maxLength={200}
          />
          {registering && <Field {...field("confirm")} label="Confirm password" type={visible ? "text" : "password"} autoComplete="new-password" maxLength={200} />}
          <div className="-mt-5 flex flex-wrap justify-between gap-x-6">
            <button type="button" aria-pressed={visible} onClick={() => setVisible(!visible)} className="min-h-11 cursor-pointer caption">
              <span className="stitch-link" data-on="">{visible ? "Hide password" : "Show password"}</span>
            </button>
            {!registering && (
              <Link href="/forgot-password" className="flex min-h-11 items-center caption"><span className="stitch-link" data-on="">Forgot your password?</span></Link>
            )}
          </div>
        </div>
      )}
      {registering && (
        <Checkbox name="agreed" checked={agreed} error={errors.agreed} onChange={(on) => { setAgreed(on); setErrors((now) => ({ ...now, agreed: "" })); }}>
          I am 18 or older, and I agree to AFSAIRA keeping these details for my account, as the{" "}
          <Link href="/privacy" target="_blank" className="underline underline-offset-4">Privacy Policy<span className="sr-only"> (opens in a new tab)</span></Link> explains.
        </Checkbox>
      )}
      <div>
        <Button type="submit" busy={busy}>{buttons[mode][busy ? 1 : 0]}</Button>
        <div role="alert">
          <Problem name="form" message={errors.form} />
          {outsider && (
            <Notice className="mt-6">
              <p className="font-medium">Your password is right, but <span className="break-words">{outsider}</span> is a customer account.</p>
              {process.env.NODE_ENV === "development" ? (
                <>
                  <p className="mt-2">To make it an administrator, open PowerShell in the <strong className="font-medium">backend</strong> folder of this project, and run:</p>
                  <code className="bg-field border-line mt-3 block overflow-x-auto border px-3 py-2.5 select-all">npm run create-admin {outsider}</code>
                  <p className="mt-3">Then sign in here again.</p>
                </>
              ) : <p className="mt-2">Ask the owner to give you access under Staff.</p>}
            </Notice>
          )}
        </div>
      </div>
    </form>
  );
}
