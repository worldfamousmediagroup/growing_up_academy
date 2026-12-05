"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { restartMission, saveMissionStep } from "@/app/student/world/actions";
import { getMission } from "@/world/missions";
import { MissionPlayer } from "@/world/missions/MissionPlayer";
import type { StepAnswer } from "@/world/missions/schema";

type Props = {
  slug: string;
  startStep: number;
  finishedBefore: boolean;
  big: boolean;
  reducedMotion: boolean;
  soundOn: boolean;
  worldHref: string | null;
  /** Test fixture: play everything, save nothing. */
  demo?: boolean;
};

export function ClassicMission({ slug, startStep, finishedBefore, big, reducedMotion, soundOn, worldHref, demo = false }: Props) {
  const router = useRouter();
  const mission = getMission(slug)!;
  const save = useCallback(
    async (step: string, answer: StepAnswer) =>
      demo ? { ok: true, correct: true, finished: step === mission.steps.at(-1)?.id, first_time: !finishedBefore } : saveMissionStep(slug, step, answer),
    [slug, demo, mission, finishedBefore],
  );
  const restart = useCallback(async () => (demo ? true : restartMission(slug)), [slug, demo]);
  return (
    <div className="mx-auto max-w-2xl space-y-4" data-testid="classic-mission">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/student" className="kid-btn kid-btn-sky min-h-11 text-base">← Back to campus</Link>
        {worldHref && <Link href={worldHref} className="kid-btn kid-btn-teal min-h-11 text-base">Play in 3D instead</Link>}
      </div>
      <section aria-labelledby="world-panel-title" className="rounded-[2rem] border-4 border-white bg-white p-5 shadow-card sm:p-7">
        <MissionPlayer
          mission={mission}
          startStep={startStep}
          finishedBefore={finishedBefore}
          big={big}
          reducedMotion={reducedMotion}
          soundOn={soundOn}
          save={save}
          restart={restart}
          onClose={() => router.push("/student")}
        />
      </section>
      <p className="text-center text-sm text-ink-soft">Draft wording for review. Your place is saved after every step.</p>
    </div>
  );
}
