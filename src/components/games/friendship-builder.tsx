"use client";

import { useMemo, useState } from "react";
import { CrewCharacter } from "@/components/crew";
import { AcademyActionButton } from "@/components/gua/ui";
import { CrewTalk, Feedback, GameBoard, PictureButton, StepHeading } from "@/components/games/kit";
import type { Choice } from "@/lib/games/core";
import { FRIEND_STORIES, PLANKS, type FriendStory, type FriendTurn } from "@/lib/games/friendship-builder";
import { stableShuffle } from "@/lib/storybook";

export function FriendshipBuilder({ seed, finish }: { seed: string; finish: () => void }) {
  const [story, setStory] = useState<FriendStory | null>(null);
  const [turn, setTurn] = useState(0);
  const [planks, setPlanks] = useState(0);
  if (!story) {
    return (
      <section aria-label="Game" className="gua-card space-y-5 p-5 tab:p-7">
        <StepHeading>Who would you like to build a friendship with?</StepHeading>
        <ul className="grid gap-4 tab:grid-cols-3">
          {FRIEND_STORIES.map((s) => (
            <li key={s.slug}>
              <PictureButton label={`${s.name}: ${s.title}`} onClick={() => setStory(s)}>
                <CrewCharacter slug={s.slug} size={150} className="h-24 w-auto tab:h-[150px]" />
              </PictureButton>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  const over = turn === story.turns.length;
  return (
    <GameBoard done={planks} total={PLANKS} label={`${planks} of ${PLANKS} planks in your friendship bridge`}>
      <Bridge story={story} planks={planks} />
      {over ? (
        <div className="space-y-4 text-center">
          <StepHeading>You built the whole bridge!</StepHeading>
          <p className="text-xl font-semibold">{story.ending}</p>
          <AcademyActionButton type="button" onClick={finish}>Finish</AcademyActionButton>
        </div>
      ) : (
        <Turn key={turn} story={story} turn={story.turns[turn]} first={turn === 0} seed={`${seed}-${turn}`} onKind={() => setPlanks(turn + 1)} onNext={() => setTurn(turn + 1)} />
      )}
    </GameBoard>
  );
}

/** You on one side, your friend on the other, and a plank for every kind choice. */
function Bridge({ story, planks }: { story: FriendStory; planks: number }) {
  return (
    <div aria-hidden="true" className="flex items-end gap-2 overflow-hidden rounded-[1.25rem] bg-gradient-to-b from-gua-soft-blue to-gua-baby px-3 pt-3">
      <span className="flex h-16 w-16 shrink-0 items-start justify-center rounded-t-2xl bg-gua-success pt-1 text-4xl tab:w-24">🧒</span>
      <div className="mb-6 grid flex-1 grid-cols-5 gap-1">
        {Array.from({ length: PLANKS }, (_, i) => (
          <span key={i} className={`grid h-9 place-items-center rounded-lg border-[3px] text-lg ${i < planks ? "animate-rise border-gua-gold-ink bg-gua-gold" : "border-dashed border-white"}`}>{i < planks ? "💛" : ""}</span>
        ))}
      </div>
      <span className="flex h-24 w-16 shrink-0 items-end justify-center rounded-t-2xl tab:w-24">
        <CrewCharacter slug={story.slug} size={92} />
      </span>
    </div>
  );
}

function Turn({ story, turn, first, seed, onKind, onNext }: { story: FriendStory; turn: FriendTurn; first: boolean; seed: string; onKind: () => void; onNext: () => void }) {
  const replies = useMemo(() => stableShuffle(turn.replies, seed), [turn, seed]);
  const [tried, setTried] = useState<Choice[]>([]);
  const last = tried.at(-1);
  const kind = tried.find((r) => r.good);
  const reply = (r: Choice) => {
    setTried([...tried.filter((x) => x !== r), r]);
    if (r.good) onKind();
  };
  return (
    <div className="space-y-4">
      {first && <p className="text-lg font-semibold">{story.scene}</p>}
      <CrewTalk slug={story.slug} read={`${first ? story.scene : ""} ${turn.says} What do you say? ${replies.map((r) => r.label).join(". ")}`}>“{turn.says}”</CrewTalk>
      <StepHeading>What do you say?</StepHeading>
      <ul className="grid gap-3 tab:grid-cols-3">
        {replies.map((r) => (
          <li key={r.label}>
            {/* One kind reply moves the talk along, so the rest close once it is said. */}
            <PictureButton icon={r.icon} label={r.label} pressed={tried.includes(r)} disabled={!!kind && r !== kind} mark={tried.includes(r) ? (r.good ? "good" : "try") : null} onClick={() => reply(r)} />
          </li>
        ))}
      </ul>
      <Feedback ok={!!last?.good}>{last?.why}</Feedback>
      {kind && <p className="text-center"><AcademyActionButton type="button" onClick={onNext}>Keep building</AcademyActionButton></p>}
    </div>
  );
}
