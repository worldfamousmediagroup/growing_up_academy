"use client";

import { useActionState, useState } from "react";
import { createInvite, type InviteState } from "@/app/parent/family-access/actions";
import { Button, Field, Notice, inputClass } from "@/components/ui";
import { DEFAULT_PERMISSIONS, PERMISSIONS, RELATIONSHIPS } from "@/lib/caregivers";

const initial: InviteState = { message: "" };

/** Invite a helper. The link is shown once, to copy or send from the parent's own email app. */
export function CaregiverInviteForm({ kids }: { kids: { id: string; nickname: string }[] }) {
  const [state, action, pending] = useActionState(createInvite, initial);
  const [copied, setCopied] = useState(false);
  if (state.ok && state.link) {
    return (
      <div className="space-y-4">
        <Notice tone="success">{state.message} Send them this link. It works once, for 7 days, and only for that email address.</Notice>
        <label className="block font-bold">Invite link
          <input readOnly value={state.link} onFocus={(e) => e.currentTarget.select()} className={`${inputClass} mt-2 font-mono text-sm`} />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="gold" onClick={async () => { await navigator.clipboard?.writeText(state.link!); setCopied(true); }}>
            {copied ? "Copied" : "Copy link"}
          </Button>
          <a href={state.mailto} className="inline-flex min-h-11 items-center rounded-full px-5 font-bold text-royal ring-1 ring-royal/30 hover:bg-royal/5">Open in my email app</a>
          <a href="/parent/family-access" className="inline-flex min-h-11 items-center rounded-full px-5 font-bold text-ink-soft hover:bg-navy/5">Done</a>
        </div>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-5" noValidate>
      {state.message && <Notice tone="error">{state.message}</Notice>}
      <Field label="Their email" hint="They sign in or create a free account with this address to accept." error={state.errors?.email}>
        <input name="email" type="email" required autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Who are they?" error={state.errors?.relationship}>
        <select name="relationship" defaultValue="grandparent" className={inputClass}>
          {RELATIONSHIPS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </Field>
      <fieldset>
        <legend className="font-bold">Which children?</legend>
        {state.errors?.children && <p className="text-sm font-bold text-red-700">{state.errors.children}</p>}
        <div className="mt-2 flex flex-wrap gap-3">
          {kids.map((k) => (
            <label key={k.id} className="flex min-h-11 items-center gap-2 rounded-full bg-ivory px-4">
              <input type="checkbox" name="children" value={k.id} defaultChecked={kids.length === 1} className="size-5 accent-royal" /> {k.nickname}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="font-bold">What can they do?</legend>
        {state.errors?.permissions && <p className="text-sm font-bold text-red-700">{state.errors.permissions}</p>}
        <div className="mt-2 space-y-2">
          {PERMISSIONS.map((p) => (
            <label key={p.value} className="flex min-h-11 items-start gap-3">
              <input type="checkbox" name="permissions" value={p.value} defaultChecked={DEFAULT_PERMISSIONS.includes(p.value)} className="mt-1 size-5 accent-royal" />
              <span><b>{p.label}</b> <span className="block text-sm text-ink-soft">{p.hint}</span></span>
            </label>
          ))}
        </div>
        <p className="mt-2 text-sm text-ink-soft">Helpers never see your Growth Journey answers, membership, consent or settings, and cannot add or delete profiles.</p>
      </fieldset>
      <Button type="submit" variant="gold" disabled={pending}>{pending ? "Creating the invite…" : "Create invite link"}</Button>
    </form>
  );
}
