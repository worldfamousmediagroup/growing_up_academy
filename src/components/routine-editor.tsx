"use client";

import { useState } from "react";
import { moveStep, PICTURES, type RoutineKind, type RoutineStep } from "@/lib/routines";

type Props = {
  action: (form: FormData) => void | Promise<void>;
  childId: string;
  routineId?: string;
  initial: { kind: RoutineKind; title: string; steps: RoutineStep[]; read_aloud: boolean; minutes_per_step: number | null; template: string | null };
};

/** Builds a routine from picture cards. Steps can be reordered with buttons (no dragging needed). */
export function RoutineEditor({ action, childId, routineId, initial }: Props) {
  const [kind, setKind] = useState<RoutineKind>(initial.kind);
  const [steps, setSteps] = useState<RoutineStep[]>(initial.steps.length ? initial.steps : [{ icon: "⭐", label: "" }]);
  const firstThen = kind === "first_then";
  const shown = firstThen ? [steps[0] ?? { icon: "⭐", label: "" }, steps[1] ?? { icon: "⭐", label: "" }] : steps;
  const update = (i: number, patch: Partial<RoutineStep>) => setSteps(shown.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const input = "min-h-12 w-full rounded-xl border border-navy/20 bg-white px-3";

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="childId" value={childId} />
      {routineId && <input type="hidden" name="routineId" value={routineId} />}
      {initial.template && <input type="hidden" name="template" value={initial.template} />}
      <input type="hidden" name="steps" value={JSON.stringify(shown.map((s) => ({ ...s, note: s.note?.trim() || undefined })))} />
      <fieldset className="flex flex-wrap gap-3">
        <legend className="mb-2 font-bold">What kind?</legend>
        {(["routine", "first_then"] as const).map((k) => (
          <label key={k} className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-full px-4 ring-2 ${kind === k ? "bg-sky/15 ring-royal" : "ring-navy/15"}`}>
            <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="size-5 accent-royal" />
            {k === "routine" ? "A routine (a list of steps)" : "A First–Then board"}
          </label>
        ))}
      </fieldset>
      <label className="block space-y-1">
        <span className="font-bold">Name</span>
        <input name="title" defaultValue={initial.title} maxLength={60} required className={input} />
      </label>

      <ol className="space-y-3" aria-label="Steps">
        {shown.map((s, i) => (
          <li key={i} className="space-y-2 rounded-2xl bg-ivory p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold text-navy">{firstThen ? (i === 0 ? "First" : "Then") : `Step ${i + 1}`}</p>
              {!firstThen && (
                <div className="flex gap-2">
                  <button type="button" disabled={i === 0} onClick={() => setSteps(moveStep(steps, i, -1))} className="min-h-11 min-w-11 rounded-full bg-white font-bold disabled:opacity-40" aria-label={`Move step ${i + 1} up`}>↑</button>
                  <button type="button" disabled={i === shown.length - 1} onClick={() => setSteps(moveStep(steps, i, 1))} className="min-h-11 min-w-11 rounded-full bg-white font-bold disabled:opacity-40" aria-label={`Move step ${i + 1} down`}>↓</button>
                  <button type="button" disabled={shown.length === 1} onClick={() => setSteps(steps.filter((_, j) => j !== i))} className="min-h-11 rounded-full bg-white px-3 font-bold text-red-800 disabled:opacity-40" aria-label={`Remove step ${i + 1}`}>Remove</button>
                </div>
              )}
            </div>
            <div className="grid gap-2 sm:grid-cols-[10rem_1fr]">
              <label className="space-y-1">
                <span className="text-sm font-bold">Picture</span>
                <select value={s.icon} onChange={(e) => update(i, { icon: e.target.value })} className={`${input} text-2xl`} aria-label={`Picture for ${firstThen ? (i === 0 ? "First" : "Then") : `step ${i + 1}`}`}>
                  {!PICTURES.some((p) => p.icon === s.icon) && <option value={s.icon}>{s.icon}</option>}
                  {PICTURES.map((p, k) => <option key={k} value={p.icon}>{p.icon} {p.label}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-sm font-bold">Words</span>
                <input value={s.label} maxLength={60} onChange={(e) => update(i, { label: e.target.value })} className={input} aria-label={`Words for ${firstThen ? (i === 0 ? "First" : "Then") : `step ${i + 1}`}`} />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-sm font-bold">Extra help (optional)</span>
              <input value={s.note ?? ""} maxLength={140} onChange={(e) => update(i, { note: e.target.value })} placeholder="For example: the blue toothbrush" className={input} />
            </label>
          </li>
        ))}
      </ol>
      {!firstThen && steps.length < 12 && (
        <button type="button" onClick={() => setSteps([...steps, { icon: "⭐", label: "" }])} className="min-h-12 rounded-full bg-sky/15 px-5 font-bold text-navy">+ Add a step</button>
      )}
      {firstThen && <p className="text-sm text-ink-soft">First–Then boards make a plan predictable. Please never use one to hold back food, comfort, rest or anything a child needs.</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex min-h-12 items-center gap-3">
          <input type="checkbox" name="read_aloud" defaultChecked={initial.read_aloud} className="size-6 accent-royal" />
          Offer read-aloud for the steps
        </label>
        <label className="space-y-1">
          <span className="font-bold">Gentle time guide (optional)</span>
          <select name="minutes_per_step" defaultValue={initial.minutes_per_step ? String(initial.minutes_per_step) : ""} className={input}>
            <option value="">No time guide</option>
            {[2, 5, 10, 15, 20, 30].map((m) => <option key={m} value={m}>About {m} minutes a step</option>)}
          </select>
        </label>
      </div>
      <button className="kid-btn kid-btn-sky min-h-12 rounded-full px-6 text-lg">Save</button>
    </form>
  );
}
