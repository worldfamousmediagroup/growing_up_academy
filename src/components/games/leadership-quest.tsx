"use client";

import { useMemo, useState } from "react";
import { CrewCharacter } from "@/components/crew";
import { ChoiceStep, Feedback, GameBoard, PictureButton, StepHeading } from "@/components/games/kit";
import { Icon } from "@/components/gua/icons";
import { AcademyActionButton } from "@/components/gua/ui";
import { MISSIONS, TEAM, type Mission, type Teammate } from "@/lib/games/leadership-quest";
import { stableShuffle } from "@/lib/storybook";

export function LeadershipQuest({ seed, finish }: { seed: string; finish: () => void }) {
  const [mission, setMission] = useState<Mission | null>(null);
  if (!mission) {
    return (
      <section aria-label="Game" className="gua-card space-y-5 p-5 tab:p-7">
        <StepHeading>Choose your mission, captain</StepHeading>
        <ul className="grid gap-4 tab:grid-cols-3">
          {MISSIONS.map((m) => (
            <li key={m.id}>
              <PictureButton icon={m.icon} label={`${m.title}. ${m.about}`} onClick={() => setMission(m)} />
            </li>
          ))}
        </ul>
      </section>
    );
  }
  return <Climb mission={mission} seed={seed} finish={finish} />;
}

function Climb({ mission, seed, finish }: { mission: Mission; seed: string; finish: () => void }) {
  const [step, setStep] = useState(0);
  const [climbed, setClimbed] = useState(0);
  const total = mission.jobs.length + mission.choices.length;
  const choice = mission.choices[step - 1];
  const top = step > mission.choices.length;
  return (
    <GameBoard done={climbed} total={total} label={`${mission.title}: ${climbed} of ${total} steps to the flag`}>
      <Trail climbed={climbed} total={total} />
      {step === 0 && <GiveJobs mission={mission} seed={seed} onGiven={setClimbed} onNext={() => setStep(1)} />}
      {choice && <ChoiceStep key={choice.id} question={choice} seed={`${seed}-${choice.id}`} nextLabel="Keep climbing" onGood={() => setClimbed(mission.jobs.length + step)} onNext={() => setStep(step + 1)} />}
      {top && (
        <div className="space-y-4 text-center">
          <StepHeading>You reached the flag!</StepHeading>
          <p className="text-xl font-semibold">{mission.ending}</p>
          <div className="flex justify-center gap-1" aria-hidden="true">{TEAM.map((t) => <CrewCharacter key={t.slug} slug={t.slug} size={130} />)}</div>
          <AcademyActionButton type="button" onClick={finish}>Finish</AcademyActionButton>
        </div>
      )}
    </GameBoard>
  );
}

/** Steps climbing up the mountain to the flag. The words above the bar say the same thing. */
function Trail({ climbed, total }: { climbed: number; total: number }) {
  return (
    <div aria-hidden="true" className="flex items-end gap-1 rounded-[1.25rem] bg-gradient-to-b from-gua-soft-blue to-white px-3 pt-2">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`flex flex-1 items-start justify-center rounded-t-lg pt-0.5 text-xl ${i < climbed ? "bg-gua-sun" : "bg-gua-baby/60"}`} style={{ height: `${2.25 + i * 0.45}rem` }}>
          {i === climbed - 1 ? "🧗" : i < climbed ? "👣" : ""}
        </span>
      ))}
      <Icon name="mountain" size={76} className="shrink-0" />
    </div>
  );
}

function GiveJobs({ mission, seed, onGiven, onNext }: { mission: Mission; seed: string; onGiven: (count: number) => void; onNext: () => void }) {
  const jobs = useMemo(() => stableShuffle(mission.jobs, seed), [mission, seed]);
  const [at, setAt] = useState(0);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [tried, setTried] = useState<string[]>([]);
  const job = jobs[at];
  const busy = (t: Teammate) => jobs.slice(0, at).find((j) => j.best === t.slug);
  const give = (t: Teammate) => {
    if (t.slug !== job.best) {
      setTried([...tried, t.slug]);
      return setNote({ ok: false, text: `${t.name} is happy to help! But look for ${job.needs.charAt(0).toLowerCase()}${job.needs.slice(1)}.` });
    }
    setNote({ ok: true, text: job.why });
    setTried([]);
    setAt(at + 1);
    onGiven(at + 1);
  };
  return (
    <div className="space-y-4">
      <StepHeading key={at}>{job ? `Who should do this job: ${job.title}?` : "Everyone has a job that fits!"}</StepHeading>
      {job && <p className="text-lg font-semibold"><span aria-hidden="true">{job.icon} </span>This job needs: <b>{job.needs.charAt(0).toLowerCase()}{job.needs.slice(1)}</b></p>}
      <ul className="grid grid-cols-1 gap-3 tab:grid-cols-4">
        {TEAM.map((t) => {
          const has = busy(t);
          return (
            <li key={t.slug}>
              <PictureButton label={has ? `${t.name}: ${has.title}` : `${t.name}. ${t.strength}`} disabled={!!has} goodText="Good fit" mark={has ? "good" : tried.includes(t.slug) ? "try" : null} onClick={() => give(t)}>
                <CrewCharacter slug={t.slug} size={120} className="h-20 w-auto tab:h-[120px]" />
              </PictureButton>
            </li>
          );
        })}
      </ul>
      <Feedback ok={!!note?.ok}>{note?.text}</Feedback>
      {!job && <p className="text-center"><AcademyActionButton type="button" onClick={onNext}>Start the mission</AcademyActionButton></p>}
    </div>
  );
}
