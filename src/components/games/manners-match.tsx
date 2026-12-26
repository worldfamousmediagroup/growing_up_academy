"use client";

import { useMemo, useState } from "react";
import { AcademyActionButton } from "@/components/gua/ui";
import { Feedback, GameBoard, StepHeading } from "@/components/games/kit";
import { mannersRounds, type MannersPair, type MannersRound } from "@/lib/games/manners-match";
import { stableShuffle } from "@/lib/storybook";

export function MannersMatch({ seed, finish }: { seed: string; finish: () => void }) {
  const rounds = useMemo(() => mannersRounds(seed), [seed]);
  const [at, setAt] = useState(0);
  const last = at === rounds.length - 1;
  return (
    <GameBoard done={at} total={rounds.length} label={`Round ${at + 1} of ${rounds.length}`}>
      <Round key={rounds[at].id} round={rounds[at]} seed={seed} nextLabel={last ? "Finish" : "Next round"} onNext={() => (last ? finish() : setAt(at + 1))} />
    </GameBoard>
  );
}

function Round({ round, seed, nextLabel, onNext }: { round: MannersRound; seed: string; nextLabel: string; onNext: () => void }) {
  const moments = useMemo(() => stableShuffle(round.pairs, `${seed}-moments`), [round, seed]);
  const manners = useMemo(() => stableShuffle(round.pairs, `${seed}-manners`), [round, seed]);
  const [matched, setMatched] = useState<MannersPair[]>([]);
  const [moment, setMoment] = useState<MannersPair | null>(null);
  const [answer, setAnswer] = useState<MannersPair | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  // Either side can be tapped first.
  const tap = (side: "moment" | "answer", pair: MannersPair) => {
    const m = side === "moment" ? pair : moment;
    const a = side === "answer" ? pair : answer;
    if (!m || !a) {
      setMoment(m);
      setAnswer(a);
      setNote(null);
      return;
    }
    if (m === a) {
      setMatched((x) => [...x, m]);
      setMoment(null);
      setAnswer(null);
      setNote({ ok: true, text: `It's a match! ${m.why}` });
    } else {
      // Keep the moment picked, so the child can simply try another answer.
      setMoment(m);
      setAnswer(null);
      setNote({ ok: false, text: `Not quite. Read it again: “${m.moment}” What would be kind?` });
    }
  };
  const look = (pair: MannersPair, picked: boolean) =>
    matched.includes(pair) ? "bg-[#e3f7e8] ring-gua-success" : picked ? "bg-gua-pale-yellow ring-gua-sun" : "bg-gua-soft-blue/60 ring-transparent hover:ring-gua-baby";
  const number = (pair: MannersPair) => matched.indexOf(pair) + 1;
  const cell = "flex min-h-20 w-full items-center gap-3 rounded-[1.25rem] p-3 text-left text-base font-bold ring-4 transition tab:p-4 tab:text-lg";

  return (
    <div className="space-y-4">
      <StepHeading>{round.title}</StepHeading>
      <p className="text-lg">Tap a moment. Then tap the good manners that fit.</p>
      <div className="grid grid-cols-2 gap-4 tab:gap-6">
        <div>
          <h3 id="moments" className="mb-2 text-xl">When this happens…</h3>
          <ul aria-labelledby="moments" className="space-y-3">
            {moments.map((p) => (
              <li key={p.moment}>
                <button type="button" aria-pressed={moment === p} disabled={matched.includes(p)} onClick={() => tap("moment", p)} className={`${cell} flex-col tab:min-h-24 tab:flex-row ${look(p, moment === p)}`}>
                  <span aria-hidden="true" className="text-4xl">{p.icon}</span>
                  <span className="flex-1">{p.moment}{matched.includes(p) && <span className="block text-gua-success-ink">✓ Match {number(p)}</span>}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 id="manners" className="mb-2 text-xl">…good manners are</h3>
          <ul aria-labelledby="manners" className="space-y-3">
            {manners.map((p) => (
              <li key={p.manners}>
                <button type="button" aria-pressed={answer === p} disabled={matched.includes(p)} onClick={() => tap("answer", p)} className={`${cell} tab:min-h-24 ${look(p, answer === p)}`}>
                  <span className="flex-1">{p.manners}{matched.includes(p) && <span className="block text-gua-success-ink">✓ Match {number(p)}</span>}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Feedback ok={!!note?.ok}>{note?.text}</Feedback>
      {matched.length === round.pairs.length && <p className="text-center"><AcademyActionButton type="button" onClick={onNext}>{nextLabel}</AcademyActionButton></p>}
    </div>
  );
}
