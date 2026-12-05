"use client";

import Link from "next/link";
import { Suspense, useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { requestPasswordReset, setPassword, signIn, signUp, type FormState } from "@/app/auth/actions";
import { Button, Field, Notice, inputClass } from "@/components/ui";

const initial: FormState = { message: "" };

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUp, initial);
  if (state.ok) return <Notice tone="success">{state.message}</Notice>;
  return (
    <form action={action} className="space-y-5" noValidate>
      {state.message && <Notice tone="error">{state.message}</Notice>}
      <Suspense fallback={null}>
        <NextField />
      </Suspense>
      <Field label="Your name" hint="Shown only to you and to your child as “your grown-up”." error={state.errors?.displayName}>
        <input name="displayName" required autoComplete="name" defaultValue={state.values?.displayName} className={inputClass} />
      </Field>
      <Field label="Email" error={state.errors?.email}>
        <input name="email" type="email" required autoComplete="email" defaultValue={state.values?.email} className={inputClass} />
      </Field>
      <Field label="Password" hint="At least 10 characters." error={state.errors?.password}>
        <input name="password" type="password" required minLength={10} autoComplete="new-password" className={inputClass} />
      </Field>
      <label className="flex min-h-11 items-start gap-3">
        <input name="adult" type="checkbox" required className="mt-1 size-5 accent-royal" />
        <span>
          <Suspense fallback="I am a parent or legal guardian and I am 18 or older.">
            <AdultLabel />
          </Suspense>{" "}I have read the{" "}
          <Link href="/privacy" className="font-bold text-royal underline">privacy policy</Link> and{" "}
          <Link href="/terms" className="font-bold text-royal underline">terms</Link>.
          {state.errors?.adult && <span className="mt-1 block text-sm font-bold text-red-700">{state.errors.adult}</span>}
        </span>
      </label>
      <div aria-hidden="true" className="hidden">
        <label>
          Leave this empty
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <Button type="submit" variant="gold" disabled={pending} className="w-full">
        {pending ? "Creating your account…" : "Create parent account"}
      </Button>
    </form>
  );
}

/** Invited helpers (grandparents, sitters) are adults but not always guardians. */
function AdultLabel() {
  const invited = (useSearchParams().get("next") ?? "").startsWith("/invite/");
  return <>{invited ? "I am 18 or older and I was invited by a parent." : "I am a parent or legal guardian and I am 18 or older."}</>;
}

function NextField() {
  const next = useSearchParams().get("next") ?? "";
  return <input type="hidden" name="next" value={next} />;
}

export function SignInForm() {
  const [state, action, pending] = useActionState(signIn, initial);
  return (
    <form action={action} className="space-y-5" noValidate>
      {state.message && <Notice tone="error">{state.message}</Notice>}
      <Suspense fallback={null}>
        <NextField />
      </Suspense>
      <Field label="Email" error={state.errors?.email}>
        <input name="email" type="email" required autoComplete="email" defaultValue={state.values?.email} className={inputClass} />
      </Field>
      <Field label="Password" error={state.errors?.password}>
        <input name="password" type="password" required autoComplete="current-password" className={inputClass} />
      </Field>
      <Button type="submit" variant="gold" disabled={pending} className="w-full">
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}

export function ResetForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, initial);
  if (state.ok) return <Notice tone="success">{state.message}</Notice>;
  return (
    <form action={action} className="flex flex-wrap items-end gap-3" noValidate>
      <div className="min-w-60 flex-1">
        <Field label="Forgot your password?" error={state.errors?.email}>
          <input name="email" type="email" placeholder="Your email" autoComplete="email" className={inputClass} />
        </Field>
      </div>
      <Button type="submit" variant="secondary" disabled={pending}>Send reset link</Button>
    </form>
  );
}

export function SetPasswordForm() {
  const [state, action, pending] = useActionState(setPassword, initial);
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.message && <Notice tone={state.ok ? "success" : "error"}>{state.message}</Notice>}
      <Field label="New password" hint="At least 10 characters." error={state.errors?.password}>
        <input name="password" type="password" required minLength={10} autoComplete="new-password" className={inputClass} />
      </Field>
      <Field label="Type it again" error={state.errors?.confirm}>
        <input name="confirm" type="password" required minLength={10} autoComplete="new-password" className={inputClass} />
      </Field>
      <Button type="submit" variant="secondary" disabled={pending}>{pending ? "Saving…" : "Save password"}</Button>
    </form>
  );
}
