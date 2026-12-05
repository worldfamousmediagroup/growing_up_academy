"use client";

import { useEffect, useState, useTransition } from "react";
import { useNarration } from "@/components/storybook/use-narration";
import { localDay, progressLine, type ChildRoutine } from "@/lib/routines";

type Props = {
  load: (day: string) => Promise<ChildRoutine[]>;
  check: (routineId: string, day: string, step: number, done: boolean) => Promise<boolean>;
  readAloud: boolean;
  narrationRate: number;
  celebrations: boolean;
};

/**
 * The child's picture routines and First–Then boards. Big tick buttons, no
 * timers that end anything, and help always counts.
 */
export function RoutineBoard({ load, check, readAloud, narrationRate, celebrations }: Props) {
  const [routines, setRoutines] = useState<ChildRoutine[] | null>(null);
  const [day] = useState(() => localDay());
  const [, start] = useTransition();
  const narration = useNarration(narrationRate);

  useEffect(() => {
    let live = true;
    load(day).then((r) => { if (live) setRoutines(r); });
    return () => { live = false; };
  }, [load, day]);

  if (routines === null) return <p className="text-lg" role="status">Getting your routines…</p>;
  if (routines.length === 0) {
    return <p className="gua-card p-8 text-center text-xl">No routines yet. Your grown-up can make one for you.</p>;
  }

  const toggle = (r: ChildRoutine, step: number) => {
    const done = !r.done.includes(step);
    setRoutines((all) => all?.map((x) => (x.id === r.id ? { ...x, done: done ? [...x.done, step] : x.done.filter((s) => s !== step) } : x)) ?? null);
    start(async () => {
      const ok = await check(r.id, day, step, done);
      if (!ok) setRoutines(await load(day));
    });
  };

  return (
    <div className="space-y-8">
      {routines.map((r) => {
        const total = r.kind === "first_then" ? 2 : r.steps.length;
        const allDone = r.done.length >= total;
        const speak = (text: string) => narration.speak([{ speaker: null, speakerSlug: null, text }]);
        return (
          <section key={r.id} aria-labelledby={`r-${r.id}`} className="gua-card space-y-4 p-5 tab:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id={`r-${r.id}`} className="text-[1.9rem] tab:text-[2.2rem]">{r.title}</h2>
              <p className="rounded-full bg-gua-soft-blue px-4 py-1 text-lg font-extrabold text-gua-academy" role="status">{progressLine(r.done.length, total)}</p>
            </div>
            {r.minutes_per_step && <p className="text-ink-soft">About {r.minutes_per_step} minutes for each step. Take the time you need.</p>}
            <ol className={r.kind === "first_then" ? "grid gap-4 sm:grid-cols-2" : "space-y-3"}>
              {r.steps.map((s, i) => {
                const on = r.done.includes(i);
                const label = r.kind === "first_then" ? `${i === 0 ? "First" : "Then"}: ${s.label}` : s.label;
                return (
                  <li key={i} className={`flex items-center gap-3 rounded-[1.5rem] p-3 ring-4 transition ${on ? "bg-[#e3f7e8] ring-gua-success" : "bg-gua-soft-blue/60 ring-transparent"} ${r.kind === "first_then" ? "flex-col text-center" : ""}`}>
                    {r.kind === "first_then" && <p className="text-2xl font-bold text-navy">{i === 0 ? "First" : "Then"}</p>}
                    <span aria-hidden="true" className={r.kind === "first_then" ? "text-8xl" : "text-5xl"}>{s.icon}</span>
                    <span className="flex-1">
                      <span className="block text-2xl font-semibold">{s.label}</span>
                      {s.note && <span className="text-lg text-ink-soft">{s.note}</span>}
                    </span>
                    <div className="flex gap-2">
                      {readAloud && r.read_aloud && narration.available && (
                        <button type="button" onClick={() => speak(`${label}. ${s.note ?? ""}`)} className="min-h-14 min-w-14 rounded-full bg-white text-2xl shadow-[inset_0_0_0_3px_rgb(135_215_250/0.8)]" aria-label={`Read ${s.label} to me`}>🔈</button>
                      )}
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggle(r, i)}
                        className={`min-h-14 rounded-full px-5 font-[family-name:var(--font-gua-display)] text-xl font-semibold ${on ? "bg-gua-success-ink text-white shadow-[0_4px_0_#0d4a1f]" : "bg-white text-gua-academy shadow-[inset_0_0_0_3px_rgb(135_215_250/0.9),0_4px_0_rgb(135_215_250/0.9)]"}`}
                      >
                        {on ? "✓ Done" : "Done?"}<span className="sr-only"> {s.label}</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
            {allDone && (
              <p className="rounded-[1.5rem] bg-gua-pale-yellow p-4 text-center font-[family-name:var(--font-gua-display)] text-2xl font-bold text-gua-academy">
                {celebrations && <span aria-hidden="true" className="celebration-motion mr-2 inline-block">🌟</span>}All done! Well done.
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
}
