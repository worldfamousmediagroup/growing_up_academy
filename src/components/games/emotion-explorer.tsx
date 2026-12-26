"use client";

import { useMemo, useState } from "react";
import { ChoiceStep, CrewTalk, Feedback, GameBoard, PictureButton, StepHeading } from "@/components/games/kit";
import { AcademyActionButton } from "@/components/gua/ui";
import { feelingStories, type FeelingStory } from "@/lib/games/emotion-explorer";
import { stableShuffle } from "@/lib/storybook";

const FLOWERS = ["🌷", "🌻", "🌸", "🌼", "🌺"];

export function EmotionExplorer({ seed, finish }: { seed: string; finish: () => void }) {
  const stories = useMemo(() => feelingStories(seed), [seed]);
  const [at, setAt] = useState(0);
  const [named, setNamed] = useState(false);
  const [grown, setGrown] = useState(0);
  const story = stories[at];
  const last = at === stories.length - 1;
  const next = () => {
    if (last) return finish();
    setAt(at + 1);
    setNamed(false);
  };
  return (
    <GameBoard done={grown} total={stories.length} label={`${grown} of ${stories.length} flowers in your feelings garden`}>
      <div aria-hidden="true" className="flex items-end justify-around rounded-[1.25rem] bg-gradient-to-b from-gua-lavender-soft to-[#cdeec6] px-4 pt-3 text-4xl tab:text-5xl">
        {stories.map((s, i) => <span key={s.id} className={i < grown ? "animate-rise" : ""}>{i < grown ? FLOWERS[i % FLOWERS.length] : "🌱"}</span>)}
      </div>
      {named ? (
        <div key={`${story.id}-help`} className="space-y-4">
          <p className="text-lg font-semibold">{story.name} feels <b>{story.feeling.name.toLowerCase()}</b>. Every feeling is okay. {story.name} can choose what to do next.</p>
          <ChoiceStep question={{ icon: story.feeling.icon, text: story.ask, choices: story.ideas }} seed={`${seed}-${story.id}`} nextLabel={last ? "Finish" : "Next feeling"} onGood={() => setGrown(at + 1)} onNext={next} />
        </div>
      ) : (
        <NameIt key={story.id} story={story} seed={`${seed}-${story.id}`} onNext={() => setNamed(true)} />
      )}
    </GameBoard>
  );
}

function NameIt({ story, seed, onNext }: { story: FeelingStory; seed: string; onNext: () => void }) {
  const feelings = useMemo(() => stableShuffle([story.feeling, ...story.others], seed), [story, seed]);
  const [tried, setTried] = useState<string[]>([]);
  const found = tried.includes(story.feeling.name);
  const question = `How do you think ${story.name} feels?`;
  return (
    <div className="space-y-4">
      <CrewTalk slug={story.who} read={`${story.story} ${story.clue} ${question} ${feelings.map((f) => f.name).join(", ")}`}>
        {story.story}
        <span className="mt-1 block"><b>Body clue:</b> {story.clue}</span>
      </CrewTalk>
      <StepHeading>{question}</StepHeading>
      <ul className="grid grid-cols-2 gap-3 tab:grid-cols-4">
        {feelings.map((f) => {
          const on = tried.includes(f.name);
          return (
            <li key={f.name}>
              <PictureButton goodText="Yes!" icon={f.icon} label={f.name} pressed={on} disabled={found && f !== story.feeling} mark={on ? (f === story.feeling ? "good" : "try") : null} onClick={() => setTried((t) => [...t.filter((x) => x !== f.name), f.name])} />
            </li>
          );
        })}
      </ul>
      <Feedback ok={found}>
        {found ? `Yes, ${story.feeling.name.toLowerCase()}! You read the clues.` : tried.length > 0 ? `Look at the body clue again: ${story.clue}` : null}
      </Feedback>
      {found && <p className="text-center"><AcademyActionButton type="button" onClick={onNext}>What next?</AcademyActionButton></p>}
    </div>
  );
}
