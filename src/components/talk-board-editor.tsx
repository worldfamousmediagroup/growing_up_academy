"use client";

import { useState } from "react";
import { moveStep } from "@/lib/routines";
import { COLUMN_CHOICES, MAX_CELLS, TALK_PICTURES, type TalkCell } from "@/lib/talk-boards";

type Props = {
  action: (form: FormData) => void | Promise<void>;
  childId: string;
  boardId?: string;
  initial: { title: string; cells: TalkCell[]; columns: number; read_aloud: boolean; template: string | null };
};

/** Builds a talk board from picture cells. Cells move with buttons (no dragging needed). */
export function TalkBoardEditor({ action, childId, boardId, initial }: Props) {
  const [cells, setCells] = useState<TalkCell[]>(initial.cells.length ? initial.cells : [{ icon: "👋", label: "Hello" }]);
  const update = (i: number, patch: Partial<TalkCell>) => setCells(cells.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  const input = "min-h-12 w-full rounded-xl border border-navy/20 bg-white px-3";

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="childId" value={childId} />
      {boardId && <input type="hidden" name="boardId" value={boardId} />}
      {initial.template && <input type="hidden" name="template" value={initial.template} />}
      <input type="hidden" name="cells" value={JSON.stringify(cells)} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="font-bold">Name</span>
          <input name="title" defaultValue={initial.title} maxLength={60} required className={input} />
        </label>
        <label className="block space-y-1">
          <span className="font-bold">Pictures in each row</span>
          <select name="columns" defaultValue={String(initial.columns)} className={input}>
            {COLUMN_CHOICES.map((n) => <option key={n} value={n}>{n} (bigger pictures with fewer)</option>)}
          </select>
        </label>
      </div>

      <ol className="space-y-3" aria-label="Pictures">
        {cells.map((c, i) => (
          <li key={i} className="space-y-2 rounded-2xl bg-ivory p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold text-navy">Picture {i + 1}</p>
              <div className="flex gap-2">
                <button type="button" disabled={i === 0} onClick={() => setCells(moveStep(cells, i, -1))} className="min-h-11 min-w-11 rounded-full bg-white font-bold disabled:opacity-40" aria-label={`Move picture ${i + 1} earlier`}>↑</button>
                <button type="button" disabled={i === cells.length - 1} onClick={() => setCells(moveStep(cells, i, 1))} className="min-h-11 min-w-11 rounded-full bg-white font-bold disabled:opacity-40" aria-label={`Move picture ${i + 1} later`}>↓</button>
                <button type="button" disabled={cells.length === 1} onClick={() => setCells(cells.filter((_, j) => j !== i))} className="min-h-11 rounded-full bg-white px-3 font-bold text-red-800 disabled:opacity-40" aria-label={`Remove picture ${i + 1}`}>Remove</button>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-[12rem_1fr]">
              <label className="space-y-1">
                <span className="text-sm font-bold">Picture</span>
                <select
                  value={c.icon}
                  onChange={(e) => {
                    const pick = TALK_PICTURES.find((p) => p.icon === e.target.value);
                    // Fill in the words too when the cell still has the old picture's words.
                    const oldWords = TALK_PICTURES.find((p) => p.icon === c.icon)?.label;
                    update(i, { icon: e.target.value, ...(pick && (!c.label || c.label === oldWords) ? { label: pick.label } : {}) });
                  }}
                  className={`${input} text-2xl`}
                  aria-label={`Picture for cell ${i + 1}`}
                >
                  {!TALK_PICTURES.some((p) => p.icon === c.icon) && <option value={c.icon}>{c.icon}</option>}
                  {TALK_PICTURES.map((p, k) => <option key={k} value={p.icon}>{p.icon} {p.label}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-sm font-bold">Words it says</span>
                <input value={c.label} maxLength={40} onChange={(e) => update(i, { label: e.target.value })} className={input} aria-label={`Words for cell ${i + 1}`} />
              </label>
            </div>
          </li>
        ))}
      </ol>
      {cells.length < MAX_CELLS && (
        <button type="button" onClick={() => setCells([...cells, { icon: "👋", label: "Hello" }])} className="min-h-12 rounded-full bg-sky/15 px-5 font-bold text-navy">+ Add a picture</button>
      )}
      <label className="flex min-h-12 items-center gap-3">
        <input type="checkbox" name="read_aloud" defaultChecked={initial.read_aloud} className="size-6 accent-royal" />
        Read the message aloud with the device&apos;s own voice
      </label>
      <p className="text-sm text-ink-soft">What your child taps is never saved or sent anywhere. Talk boards are free on every plan.</p>
      <button className="kid-btn kid-btn-sky min-h-12 rounded-full px-6 text-lg">Save</button>
    </form>
  );
}
