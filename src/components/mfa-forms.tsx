"use client";

import { useActionState, useState, useTransition } from "react";
import { startEnrollment, verifyCode, type MfaState } from "@/app/admin/mfa/actions";
import { Button, Field, Notice, inputClass } from "@/components/ui";

export function MfaForm({ factorId }: { factorId?: string }) {
  const [enrollment, setEnrollment] = useState<MfaState | null>(null);
  const [starting, startTransition] = useTransition();
  const [state, action, pending] = useActionState(verifyCode, { message: "" });
  const activeFactor = enrollment?.factorId ?? factorId;

  if (!activeFactor) {
    return (
      <div className="space-y-4">
        {enrollment?.message && <Notice tone="error">{enrollment.message}</Notice>}
        <p>Staff accounts must use two-step sign-in. You need an authenticator app such as 1Password, Google Authenticator or Authy.</p>
        <Button disabled={starting} onClick={() => startTransition(async () => setEnrollment(await startEnrollment()))}>
          Set up two-step sign-in
        </Button>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-4">
      {state.message && <Notice tone="error">{state.message}</Notice>}
      {enrollment?.qr && (
        <div className="space-y-2">
          <p>Scan this code with your authenticator app:</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={enrollment.qr} alt="Two-step sign-in QR code" width={200} height={200} className="rounded-xl bg-white p-2 ring-1 ring-navy/10" />
          <p className="text-sm text-ink-soft">Or enter this key: <code className="break-all">{enrollment.secret}</code></p>
        </div>
      )}
      <input type="hidden" name="factorId" value={activeFactor} />
      <Field label="6-digit code">
        <input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} className={inputClass} />
      </Field>
      <Button type="submit" disabled={pending}>Verify</Button>
    </form>
  );
}
