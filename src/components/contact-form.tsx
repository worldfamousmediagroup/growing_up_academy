"use client";

import { useActionState } from "react";
import { sendContactMessage, type ContactState } from "@/app/(site)/contact/actions";
import { Button, Field, Notice, inputClass } from "@/components/ui";

const TOPICS = [
  ["general", "General question"],
  ["account", "My account"],
  ["billing", "Billing"],
  ["privacy", "Privacy or my child's data"],
  ["school", "Schools and organizations"],
  ["press", "Press and partnerships"],
] as const;

export function ContactForm({ defaultTopic = "general", schoolFields = false }: { defaultTopic?: string; schoolFields?: boolean }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContactMessage, { ok: false, message: "" });
  if (state.ok) return <Notice tone="success">{state.message}</Notice>;
  return (
    <form action={action} className="space-y-5" noValidate>
      {state.message && <Notice tone="error">{state.message}</Notice>}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Your name" error={state.errors?.name}>
          <input name="name" required autoComplete="name" defaultValue={state.values?.name} className={inputClass} />
        </Field>
        <Field label="Email" error={state.errors?.email}>
          <input name="email" type="email" required autoComplete="email" defaultValue={state.values?.email} className={inputClass} />
        </Field>
      </div>
      {schoolFields ? (
        <input type="hidden" name="topic" value="school" />
      ) : (
        <Field label="Topic">
          <select key={state.values?.topic ?? "initial"} name="topic" defaultValue={state.values?.topic ?? defaultTopic} className={inputClass}>
            {TOPICS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
      )}
      <Field
        label="Message"
        hint={schoolFields ? "Tell us about your school or organization, the ages you teach and what you are looking for." : "Please do not include your child's personal details."}
        error={state.errors?.message}
      >
        <textarea name="message" required rows={6} defaultValue={state.values?.message} className={inputClass} />
      </Field>
      <div aria-hidden="true" className="hidden">
        <label>
          Leave this empty
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
