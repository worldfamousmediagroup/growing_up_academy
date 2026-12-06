"use client";

import { useActionState, useState } from "react";
import { renewFamilyCode, rememberFamilyHere, saveKidSignIn, type KidSetupState } from "@/app/parent/kid-sign-in-actions";
import { PictureGrid, PictureSlots } from "@/components/kid-sign-in";
import { Button, Notice } from "@/components/ui";
import { KID_CODE_LENGTH } from "@/lib/kid-pictures";

export type KidSignInEvent = { created_at: string; succeeded: boolean; locked: boolean };

const when = (iso: string) => new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** Parent controls for one child's kid sign-in. */
export function KidSignInSetup({
  childId,
  nickname,
  enabled,
  hasCode,
  lockedUntil,
  familyCode,
  rememberedHere,
  events,
}: {
  childId: string;
  nickname: string;
  enabled: boolean;
  hasCode: boolean;
  lockedUntil: string | null;
  familyCode: string;
  rememberedHere: boolean;
  events: KidSignInEvent[];
}) {
  const [state, action, pending] = useActionState<KidSetupState, FormData>(saveKidSignIn, { message: "" });
  const [picking, setPicking] = useState(!hasCode);
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <div className="space-y-5">
      {state.message && <Notice tone={state.ok ? "success" : "error"}>{state.message}</Notice>}
      <div className="flex flex-wrap items-center gap-3">
        <span className={`rounded-full px-3 py-1 text-sm font-bold ${enabled ? "bg-[#dff5e3] text-[#1d6b34]" : "bg-sky/15 text-navy"}`}>{enabled ? "On" : "Off"}</span>
        {lockedUntil && <span className="rounded-full bg-[#fff4d6] px-3 py-1 text-sm font-bold">Locked after wrong tries until {when(lockedUntil)}</span>}
      </div>

      <form action={action} className="space-y-4">
        <input type="hidden" name="childId" value={childId} />
        <input type="hidden" name="pictures" value={picking ? picked.join("-") : ""} />
        {picking ? (
          <div className="space-y-3 rounded-2xl bg-ivory p-4">
            <p className="font-bold">Choose {nickname}&apos;s 4 secret pictures, in order</p>
            <PictureSlots picked={picked} onClear={() => setPicked([])} />
            <div className="max-w-sm"><PictureGrid picked={picked} onPick={(id) => setPicked((p) => (p.length < KID_CODE_LENGTH ? [...p, id] : p))} /></div>
            <p className="text-sm text-ink-soft">Show {nickname} the pictures and keep them between you. You can change them any time.</p>
          </div>
        ) : (
          <button type="button" onClick={() => setPicking(true)} className="font-bold text-royal underline">Change the secret pictures</button>
        )}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" name="turnOn" value="on" variant="gold" disabled={pending || (picking && picked.length !== KID_CODE_LENGTH)}>
            {enabled ? "Save" : "Turn on kid sign-in"}
          </Button>
          {enabled && (
            <Button type="submit" name="turnOn" value="off" variant="secondary" disabled={pending}>
              Turn off
            </Button>
          )}
        </div>
      </form>

      <div className="space-y-2 rounded-2xl bg-sky/10 p-4">
        <p>
          Family code: <strong className="font-mono text-lg tracking-wider">{familyCode}</strong>
        </p>
        <p className="text-sm text-ink-soft">Kids type this on the Kids sign in page. It works for every child in your family who has kid sign-in on.</p>
        <div className="flex flex-wrap gap-2">
          <form action={rememberFamilyHere}>
            <input type="hidden" name="childId" value={childId} />
            {rememberedHere && <input type="hidden" name="forget" value="1" />}
            <Button type="submit" variant="secondary">{rememberedHere ? "Forget it on this device" : "Remember it on this device"}</Button>
          </form>
          <form action={renewFamilyCode}>
            <input type="hidden" name="childId" value={childId} />
            <Button type="submit" variant="secondary">Make a new family code</Button>
          </form>
        </div>
        <p className="text-sm text-ink-soft">Only remember it on your own family&apos;s devices, not at school or the library.</p>
      </div>

      <div>
        <h3 className="font-bold">Recent sign-ins</h3>
        {events.length === 0 ? (
          <p className="text-ink-soft">No sign-ins yet.</p>
        ) : (
          <ul className="mt-1 space-y-1">
            {events.map((e) => (
              <li key={e.created_at}>
                {when(e.created_at)}: {e.succeeded ? "signed in" : e.locked ? "wrong pictures, locked for 15 minutes" : "wrong pictures"}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
