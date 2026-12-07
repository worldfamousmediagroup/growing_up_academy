"use client";

import { useActionState, useState } from "react";
import {
  addFamilyEvent,
  createChild,
  deleteAccount,
  deleteChild,
  giveConsent,
  saveDisplayName,
  saveNotificationPreferences,
  updateChild,
  type ActionState,
} from "@/app/parent/actions";
import { Avatar } from "@/components/avatar";
import { Button, Field, Notice, inputClass } from "@/components/ui";
import { accessoriesFor, AVATAR_OPTIONS, DEFAULT_AVATAR, hairFor, INTERESTS, MAX_INTERESTS, OPTION_LABELS, switchLook, type AvatarChoice, type Look } from "@/lib/avatars";

const initial: ActionState = { message: "" };

function Result({ state }: { state: ActionState }) {
  if (!state.message) return null;
  return <Notice tone={state.ok ? "success" : "error"}>{state.message}</Notice>;
}

export function ConsentForm() {
  const [state, action, pending] = useActionState(giveConsent, initial);
  return (
    <form action={action} className="space-y-5" noValidate>
      <Result state={state} />
      <label className="flex items-start gap-3">
        <input type="checkbox" name="guardian" className="mt-1 size-5 accent-royal" />
        <span>
          I am the parent or legal guardian of the child or children I will add.
          {state.errors?.guardian && <span className="block text-sm font-bold text-red-700">{state.errors.guardian}</span>}
        </span>
      </label>
      <label className="flex items-start gap-3">
        <input type="checkbox" name="agree" className="mt-1 size-5 accent-royal" />
        <span>
          I have read the notice above and I agree to Growing Up Academy collecting and using my child&apos;s information as it
          describes. I can revoke this consent at any time.
          {state.errors?.agree && <span className="block text-sm font-bold text-red-700">{state.errors.agree}</span>}
        </span>
      </label>
      <Field label="Type your full name to sign" error={state.errors?.signerName}>
        <input name="signerName" autoComplete="name" defaultValue={state.values?.signerName as string | undefined} className={inputClass} />
      </Field>
      <Button type="submit" variant="gold" disabled={pending}>
        {pending ? "Saving…" : "Give consent and continue"}
      </Button>
    </form>
  );
}

function Swatches({ name, values, value, onChange, label }: { name: string; values: readonly string[]; value: string; onChange: (v: string) => void; label: string }) {
  return (
    <fieldset>
      <legend className="font-bold">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {values.map((v) => (
          <label key={v} className="cursor-pointer">
            <input type="radio" name={name} value={v} checked={value === v} onChange={() => onChange(v)} className="peer sr-only" />
            {v.startsWith("#") ? (
              <span className="block size-11 rounded-full ring-2 ring-transparent ring-offset-2 peer-checked:ring-royal peer-focus-visible:ring-sky" style={{ background: v }}>
                <span className="sr-only">{v}</span>
              </span>
            ) : (
              <span className="block min-h-11 rounded-full bg-white px-4 py-2.5 capitalize ring-1 ring-navy/15 peer-checked:bg-royal peer-checked:text-white peer-focus-visible:ring-sky">
                {OPTION_LABELS[v] ?? v}
              </span>
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

type ChildInitial = { id: string; nickname: string; birth_year: number; avatar: AvatarChoice; interests: string[] };

export function ChildForm({ child, years }: { child?: ChildInitial; years: number[] }) {
  const [state, action, pending] = useActionState(child ? updateChild : createChild, initial);
  const [avatar, setAvatar] = useState<AvatarChoice>(child?.avatar ?? DEFAULT_AVATAR);
  const set = (key: keyof AvatarChoice) => (v: string) => setAvatar((a) => ({ ...a, [key]: v }));
  const [picked, setPicked] = useState<string[]>(() => (state.values?.interests as string[] | undefined) ?? child?.interests ?? []);
  const togglePick = (i: string, on: boolean) => setPicked((p) => (on ? [...p, i] : p.filter((x) => x !== i)));
  return (
    <form action={action} className="space-y-6" noValidate>
      <Result state={state} />
      {child && <input type="hidden" name="id" value={child.id} />}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="First name or nickname" hint="Shown only inside your family. No surnames, please." error={state.errors?.nickname}>
          <input name="nickname" defaultValue={(state.values?.nickname as string | undefined) ?? child?.nickname} maxLength={20} autoComplete="off" className={inputClass} />
        </Field>
        <Field label="Birth year" hint="We use the year only, to choose the right division." error={state.errors?.birthYear}>
          <select key={String(state.values?.birthYear ?? "initial")} name="birthYear" defaultValue={(state.values?.birthYear as string | undefined) ?? child?.birth_year ?? ""} className={inputClass}>
            <option value="" disabled>Choose a year</option>
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </Field>
      </div>
      <div className="grid gap-6 rounded-2xl bg-ivory p-5 md:grid-cols-[auto_1fr]">
        <div className="justify-self-center"><Avatar avatar={avatar} size={140} label="Avatar preview" /></div>
        <div className="space-y-4">
          {state.errors?.avatar && <p className="font-bold text-red-700" role="alert">{state.errors.avatar}</p>}
          <Swatches name="look" label="Boy or girl" values={AVATAR_OPTIONS.look} value={avatar.look} onChange={(v) => setAvatar((a) => switchLook(a, v as Look))} />
          <Swatches name="skin" label="Skin" values={AVATAR_OPTIONS.skin} value={avatar.skin} onChange={set("skin")} />
          <Swatches name="hair" label="Hair" values={hairFor(avatar.look)} value={avatar.hair} onChange={set("hair")} />
          <Swatches name="hairColor" label="Hair color" values={AVATAR_OPTIONS.hairColor} value={avatar.hairColor} onChange={set("hairColor")} />
          <Swatches name="outfit" label="Outfit" values={AVATAR_OPTIONS.outfit} value={avatar.outfit} onChange={set("outfit")} />
          <Swatches name="accessory" label="Accessory" values={accessoriesFor(avatar.look)} value={avatar.accessory} onChange={set("accessory")} />
        </div>
      </div>
      <fieldset>
        <legend className="font-bold">Interests (optional, up to {MAX_INTERESTS})</legend>
        {picked.length >= MAX_INTERESTS && <p className="mt-1 text-sm text-ink-soft" aria-live="polite">That&apos;s {MAX_INTERESTS}. Tap one to swap it for another.</p>}
        {state.errors?.interests && <p className="mt-1 font-bold text-red-700" role="alert">{state.errors.interests}</p>}
        <div className="mt-2 flex flex-wrap gap-2">
          {INTERESTS.map((i) => {
            const on = picked.includes(i);
            const full = !on && picked.length >= MAX_INTERESTS;
            return (
            <label key={i} className={full ? "cursor-not-allowed opacity-50" : "cursor-pointer"}>
              <input type="checkbox" name="interests" value={i} checked={on} disabled={full} onChange={(e) => togglePick(i, e.target.checked)} className="peer sr-only" />
              <span className="block min-h-11 rounded-full bg-white px-4 py-2.5 ring-1 ring-navy/15 peer-checked:bg-teal peer-checked:text-white peer-focus-visible:ring-sky">{i}</span>
            </label>
            );
          })}
        </div>
      </fieldset>
      <Button type="submit" variant="gold" disabled={pending}>
        {pending ? "Saving…" : child ? "Save changes" : "Add child"}
      </Button>
    </form>
  );
}

export function DeleteChildForm({ id, nickname }: { id: string; nickname: string }) {
  const [state, action, pending] = useActionState(deleteChild, initial);
  return (
    <form action={action} className="space-y-4">
      <Result state={state} />
      <input type="hidden" name="id" value={id} />
      <Field label={`Type ${nickname} to confirm`} error={state.errors?.confirm}>
        <input name="confirm" autoComplete="off" className={inputClass} />
      </Field>
      <Button type="submit" variant="danger" disabled={pending}>Delete {nickname}&apos;s profile and all progress</Button>
    </form>
  );
}

export function FamilyEventForm({ kids }: { kids: { id: string; nickname: string }[] }) {
  const [state, action, pending] = useActionState(addFamilyEvent, initial);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2" noValidate>
      <div className="sm:col-span-2"><Result state={state} /></div>
      <Field label="Activity" error={state.errors?.title}>
        <input name="title" maxLength={120} defaultValue={state.values?.title as string | undefined} placeholder="Set the table for Sunday dinner" className={inputClass} />
      </Field>
      <Field label="Date" error={state.errors?.startsOn}>
        <input name="startsOn" type="date" defaultValue={state.values?.startsOn as string | undefined} className={inputClass} />
      </Field>
      <Field label="For">
        <select name="childId" className={inputClass}>
          <option value="">The whole family</option>
          {kids.map((c) => (
            <option key={c.id} value={c.id}>{c.nickname}</option>
          ))}
        </select>
      </Field>
      <label className="flex min-h-11 items-center gap-3 self-end">
        <input type="checkbox" name="remind" className="size-5 accent-royal" /> Remind me
      </label>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>Add activity</Button>
      </div>
    </form>
  );
}

export function NotificationForm({ prefs }: { prefs: { approval_emails: boolean; weekly_report: boolean; product_news: boolean } }) {
  const [state, action, pending] = useActionState(saveNotificationPreferences, initial);
  const rows = [
    ["approval_emails", "Email me when a challenge is ready for my approval"],
    ["weekly_report", "Weekly progress summary"],
    ["product_news", "News about new programs and books"],
  ] as const;
  return (
    <form action={action} className="space-y-3">
      <Result state={state} />
      {rows.map(([name, label]) => (
        <label key={name} className="flex min-h-11 items-center gap-3">
          <input type="checkbox" name={name} defaultChecked={prefs[name]} className="size-5 accent-royal" /> {label}
        </label>
      ))}
      <Button type="submit" variant="secondary" disabled={pending}>Save preferences</Button>
    </form>
  );
}

export function DisplayNameForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState(saveDisplayName, initial);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <div className="min-w-60 flex-1">
        <Field label="Your name" error={state.errors?.displayName}>
          <input name="displayName" defaultValue={name} maxLength={80} className={inputClass} />
        </Field>
      </div>
      <Button type="submit" variant="secondary" disabled={pending}>Save</Button>
      <div className="w-full">{state.ok && <Result state={state} />}</div>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState(deleteAccount, initial);
  return (
    <form action={action} className="space-y-4">
      <Result state={state} />
      <Field label="Enter your password to confirm" error={state.errors?.password}>
        <input name="password" type="password" autoComplete="current-password" className={inputClass} />
      </Field>
      <Button type="submit" variant="danger" disabled={pending}>Delete my account and my family&apos;s data</Button>
    </form>
  );
}
