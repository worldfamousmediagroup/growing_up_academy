"use client";

import { useMemo, useState } from "react";
import { AcademyActionButton, CheckRow } from "@/components/gua/ui";
import { ChoiceStep, Feedback, GameBoard, PictureButton, StepHeading } from "@/components/games/kit";
import type { Choice } from "@/lib/games/core";
import { DAY, daySurprises, JOBS_PER_PART, type DayPart } from "@/lib/games/responsibility-challenge";
import { stableShuffle } from "@/lib/storybook";

type Step = "plan" | "surprise" | "do";
const STEPS: Step[] = ["plan", "surprise", "do"];

export function ResponsibilityChallenge({ seed, finish }: { seed: string; finish: () => void }) {
  const surprises = useMemo(() => daySurprises(seed), [seed]);
  const [part, setPart] = useState(0);
  const [step, setStep] = useState<Step>("plan");
  const [plan, setPlan] = useState<Choice[][]>(DAY.map(() => []));
  const now = DAY[part];
  const next = () => {
    const i = STEPS.indexOf(step);
    if (i < STEPS.length - 1) return setStep(STEPS[i + 1]);
    if (part === DAY.length - 1) return finish();
    setPart(part + 1);
    setStep("plan");
  };
  return (
    <GameBoard done={part * STEPS.length + STEPS.indexOf(step)} total={DAY.length * STEPS.length} label={`${now.icon} ${now.title}, part ${part + 1} of ${DAY.length} of your day`}>
      {step === "plan" && <Plan key={now.id} part={now} seed={seed} onNext={(jobs) => { setPlan((p) => p.map((x, i) => (i === part ? jobs : x))); next(); }} />}
      {step === "surprise" && <ChoiceStep key={surprises[part].id} question={surprises[part]} seed={seed} nextLabel="Back to my jobs" onNext={next} />}
      {step === "do" && <DoJobs key={`${now.id}-do`} jobs={plan[part]} nextLabel={part === DAY.length - 1 ? "Finish my day" : `Go to ${DAY[part + 1].title.toLowerCase()}`} onNext={next} />}
    </GameBoard>
  );
}

function Plan({ part, seed, onNext }: { part: DayPart; seed: string; onNext: (jobs: Choice[]) => void }) {
  const jobs = useMemo(() => stableShuffle(part.jobs, `${seed}-${part.id}`), [part, seed]);
  const [picked, setPicked] = useState<Choice[]>([]);
  const [last, setLast] = useState<Choice | null>(null);
  const full = picked.length === JOBS_PER_PART;
  const tap = (job: Choice) => {
    if (picked.includes(job)) {
      setPicked(picked.filter((j) => j !== job));
      return setLast(null);
    }
    setLast(job);
    if (job.good) setPicked([...picked, job]);
  };
  return (
    <div className="space-y-4">
      <StepHeading>Pick two jobs for your {part.title.toLowerCase()} plan</StepHeading>
      <ul className="grid gap-3 tab:grid-cols-2 desk:grid-cols-4">
        {jobs.map((j) => {
          const on = picked.includes(j);
          return (
            <li key={j.label}>
              <PictureButton icon={j.icon} label={j.label} pressed={on} disabled={full && !on} mark={on ? "good" : last === j ? "try" : null} onClick={() => tap(j)} />
            </li>
          );
        })}
      </ul>
      <Feedback ok={!!last?.good}>{last?.why}</Feedback>
      <p className="text-center text-lg font-bold">{picked.length} of {JOBS_PER_PART} jobs picked{full && ". Tap a job again to swap it."}</p>
      {full && <p className="text-center"><AcademyActionButton type="button" onClick={() => onNext(picked)}>That&apos;s my plan!</AcademyActionButton></p>}
    </div>
  );
}

function DoJobs({ jobs, nextLabel, onNext }: { jobs: Choice[]; nextLabel: string; onNext: () => void }) {
  const [done, setDone] = useState<Choice[]>([]);
  const upNext = jobs.find((j) => !done.includes(j));
  return (
    <div className="space-y-4">
      <StepHeading>Now do your jobs and check them off</StepHeading>
      <ul className="rounded-[1.25rem] bg-white px-4 py-1 ring-4 ring-gua-soft-blue">
        {jobs.map((j) => <CheckRow key={j.label} done={done.includes(j)}><span aria-hidden="true">{j.icon} </span>{j.label}</CheckRow>)}
      </ul>
      <p role="status" className="text-center text-lg font-bold">{upNext ? `${done.length} of ${jobs.length} jobs done` : "Every job is done. You kept your promise to yourself!"}</p>
      <p className="text-center">
        {upNext
          ? <AcademyActionButton type="button" icon="check" onClick={() => setDone([...done, upNext])}>I did it: {upNext.label}</AcademyActionButton>
          : <AcademyActionButton type="button" onClick={onNext}>{nextLabel}</AcademyActionButton>}
      </p>
    </div>
  );
}
