"use client";

import { useMemo, useState } from "react";
import { AcademyActionButton } from "@/components/gua/ui";
import { ChoiceStep, GameBoard, StepHeading } from "@/components/games/kit";
import { PLACES, townQuestions } from "@/lib/games/safety-explorer";

export function SafetyExplorer({ seed, finish }: { seed: string; finish: () => void }) {
  const questions = useMemo(() => townQuestions(seed), [seed]);
  const [stamps, setStamps] = useState<string[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const place = PLACES.find((p) => p.id === open);
  const all = stamps.length === PLACES.length;
  return (
    <GameBoard done={stamps.length} total={PLACES.length} label={`${stamps.length} of ${PLACES.length} safety stamps`}>
      {place ? (
        <div key={place.id} className="space-y-4">
          <p className="text-lg font-extrabold text-gua-academy-soft"><span aria-hidden="true">{place.icon} </span>{place.name}</p>
          <ChoiceStep question={questions[place.id]} seed={`${seed}-${place.id}`} nextLabel="Get my stamp" onNext={() => { setStamps((s) => (s.includes(place.id) ? s : [...s, place.id])); setOpen(null); }} />
        </div>
      ) : (
        <div className="space-y-4">
          <StepHeading key={stamps.length}>{all ? "You explored the whole town!" : stamps.length === 0 ? "Where shall we go first?" : "Stamp collected! Where to next?"}</StepHeading>
          <div className="relative overflow-hidden rounded-[1.5rem] bg-[#cdeec6] p-4 tab:p-6">
            {/* The roads. */}
            <span aria-hidden="true" className="decor absolute inset-x-0 top-1/2 h-8 -translate-y-1/2 bg-[#b8c4d6]" />
            <span aria-hidden="true" className="decor absolute inset-x-0 top-1/2 border-t-4 border-dashed border-white" />
            <ul className="relative grid grid-cols-2 gap-4 tab:grid-cols-3 tab:gap-x-8 tab:gap-y-14">
              {PLACES.map((p) => {
                const done = stamps.includes(p.id);
                return (
                  <li key={p.id}>
                    <button type="button" disabled={done} onClick={() => setOpen(p.id)}
                      className={`flex h-full min-h-32 w-full flex-col items-center justify-center gap-1 rounded-[1.5rem] border-4 p-3 text-center text-xl font-bold shadow-[var(--shadow-gua-card)] transition ${done ? "border-gua-success bg-[#e3f7e8]" : "border-white bg-white hover:-translate-y-1"}`}>
                      <span aria-hidden="true" className="text-5xl">{p.icon}</span>
                      {p.name}
                      {done && <span className="text-base text-gua-success-ink">✓ Stamp collected</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          {stamps.length > 0 && (
            <div className="rounded-[1.25rem] bg-gua-pale-yellow p-4">
              <h3 className="text-xl">My safety rules</h3>
              <ul className="mt-2 grid gap-x-6 gap-y-1 text-lg tab:grid-cols-2">
                {PLACES.filter((p) => stamps.includes(p.id)).map((p) => <li key={p.id}><b>{p.name}:</b> {p.rule}</li>)}
              </ul>
            </div>
          )}
          {all && <p className="text-center"><AcademyActionButton type="button" onClick={finish}>Finish</AcademyActionButton></p>}
          <p className="text-center text-gua-academy-soft">This game is for practice. In a real emergency, get a grown-up right away, or call 911 if no grown-up can help.</p>
        </div>
      )}
    </GameBoard>
  );
}
