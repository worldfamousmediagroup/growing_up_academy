"use client";

import { useActionState, useState } from "react";
import { findFamily, kidSignIn, type FamilyState, type KidChild, type KidSignInState } from "@/app/kids/actions";
import { Avatar } from "@/components/avatar";
import { readAvatar } from "@/lib/avatars";
import { KID_CODE_LENGTH, KID_PICTURES } from "@/lib/kid-pictures";

const pictureName = (id: string) => KID_PICTURES.find((p) => p.id === id)?.label ?? id;

/** The 12-picture grid. Kids tap 4 in order. Also used by parents to set a code. */
export function PictureGrid({ picked, onPick, disabled }: { picked: string[]; onPick: (id: string) => void; disabled?: boolean }) {
  return (
    <div className="grid grid-cols-4 gap-2.5 sm:gap-3" role="group" aria-label="Pictures">
      {KID_PICTURES.map((p) => (
        <button
          key={p.id}
          type="button"
          disabled={disabled || picked.length >= KID_CODE_LENGTH}
          onClick={() => onPick(p.id)}
          aria-label={p.label}
          className="grid aspect-square place-items-center rounded-2xl bg-white text-4xl shadow-[var(--shadow-gua-card)] ring-2 ring-gua-baby/60 transition hover:-translate-y-0.5 hover:ring-gua-sun disabled:opacity-50 sm:text-5xl"
        >
          <span aria-hidden="true">{p.emoji}</span>
        </button>
      ))}
    </div>
  );
}

/** Four slots showing the pictures tapped so far. */
export function PictureSlots({ picked, onClear }: { picked: string[]; onClear: () => void }) {
  return (
    <div className="flex items-center justify-center gap-2.5">
      {Array.from({ length: KID_CODE_LENGTH }, (_, i) => {
        const p = KID_PICTURES.find((x) => x.id === picked[i]);
        return (
          <span key={i} className="grid size-14 place-items-center rounded-2xl border-[3px] border-dashed border-gua-baby bg-white text-3xl" aria-label={p ? p.label : "empty"}>
            {p ? <span aria-hidden="true">{p.emoji}</span> : null}
          </span>
        );
      })}
      <button type="button" onClick={onClear} className="gua-btn gua-btn-white gua-btn-xs ml-1" disabled={picked.length === 0}>
        Start over
      </button>
    </div>
  );
}

function ChoosePictures({ code, child, onBack }: { code: string; child: KidChild; onBack: () => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [state, action, pending] = useActionState<KidSignInState, FormData>(kidSignIn, { message: "" });
  const [shown, setShown] = useState(state);
  // A new answer from the server clears the pictures for another try.
  if (shown !== state) {
    setShown(state);
    setPicked([]);
  }
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="code" value={code} />
      <input type="hidden" name="childId" value={child.id} />
      <input type="hidden" name="pictures" value={picked.join("-")} />
      <div className="flex items-center gap-4">
        <Avatar avatar={readAvatar(child.avatar)} size={72} />
        <div>
          <p className="font-[family-name:var(--font-gua-display)] text-3xl font-bold text-gua-academy">Hi, {child.nickname}!</p>
          <p className="text-lg text-gua-academy-soft">Tap your 4 secret pictures.</p>
        </div>
      </div>
      {state.message && (
        <p role="alert" className="rounded-2xl bg-[#fff4d6] px-4 py-3 text-lg font-semibold text-gua-academy">{state.message}</p>
      )}
      <PictureSlots picked={picked} onClear={() => setPicked([])} />
      <PictureGrid picked={picked} disabled={pending || state.locked} onPick={(id) => setPicked((p) => (p.length < KID_CODE_LENGTH ? [...p, id] : p))} />
      <p className="sr-only" aria-live="polite">{picked.map(pictureName).join(", ")}</p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="gua-btn gua-btn-white gua-btn-sm">Not me</button>
        <button type="submit" className="gua-btn" disabled={pending || picked.length !== KID_CODE_LENGTH}>
          {pending ? "Opening…" : "Let's go!"}
        </button>
      </div>
    </form>
  );
}

function ChooseKid({ kids, onChoose }: { kids: KidChild[]; onChoose: (k: KidChild) => void }) {
  return (
    <div className="space-y-4">
      <p className="font-[family-name:var(--font-gua-display)] text-3xl font-bold text-gua-academy">Who&apos;s learning today?</p>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {kids.map((k) => (
          <li key={k.id}>
            <button type="button" onClick={() => onChoose(k)} className="gua-tile w-full flex-col gap-2 p-4">
              <Avatar avatar={readAvatar(k.avatar)} size={96} />
              <span className="text-2xl">{k.nickname}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FamilyCodeForm() {
  const [state, action, pending] = useActionState<FamilyState, FormData>(findFamily, { message: "" });
  if (state.code && state.children) return <KidSteps code={state.code} kids={state.children} />;
  return (
    <form action={action} className="space-y-4">
      <label className="block space-y-2">
        <span className="font-[family-name:var(--font-gua-display)] text-3xl font-bold text-gua-academy">What&apos;s your family code?</span>
        <span className="block text-lg text-gua-academy-soft">Your grown-up can find it in Settings. It looks like SUNNY-4821.</span>
        <input
          name="code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="SUNNY-4821"
          className="w-full rounded-2xl border-[3px] border-gua-baby bg-white px-5 py-4 text-center font-[family-name:var(--font-gua-display)] text-3xl font-bold tracking-widest text-gua-academy uppercase"
        />
      </label>
      {state.message && <p role="alert" className="rounded-2xl bg-[#fff4d6] px-4 py-3 text-lg font-semibold text-gua-academy">{state.message}</p>}
      <button type="submit" className="gua-btn w-full" disabled={pending}>{pending ? "Looking…" : "Next"}</button>
    </form>
  );
}

export function KidSteps({ code, kids }: { code: string; kids: KidChild[] }) {
  const [kid, setKid] = useState<KidChild | null>(kids.length === 1 ? kids[0] : null);
  if (kid) return <ChoosePictures code={code} child={kid} onBack={() => setKid(null)} />;
  return <ChooseKid kids={kids} onChoose={setKid} />;
}

export function KidSignIn({ remembered }: { remembered: { code: string; kids: KidChild[] } | null }) {
  return remembered ? <KidSteps code={remembered.code} kids={remembered.kids} /> : <FamilyCodeForm />;
}
