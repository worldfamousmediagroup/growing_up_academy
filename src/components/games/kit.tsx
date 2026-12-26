"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CREW, CrewCharacter, type CrewSlug } from "@/components/crew";
import { AcademyActionButton, AcademyButton, ProgressBar } from "@/components/gua/ui";
import { useNarration } from "@/components/storybook/use-narration";
import type { Choice, GameInfo, Question } from "@/lib/games/core";
import { stableShuffle } from "@/lib/storybook";

/**
 * Shared pieces for every game in My Games: the welcome card, the talking
 * Crew member, picture choices with kind retries, and the last screen. Games
 * are tap only, have no timers and save nothing.
 */

type ReadSettings = { readAloud: boolean; rate: number };
const ReadContext = createContext<ReadSettings>({ readAloud: false, rate: 1 });

/** Reads the words on screen with the device's own voice, when the child's settings allow it. */
function ListenButton({ text, slug }: { text: string; slug?: CrewSlug }) {
  const { readAloud, rate } = useContext(ReadContext);
  const narration = useNarration(rate);
  // Game lines have no Crew recordings yet, so a device without a voice would stay silent.
  if (!readAloud || !narration.hasDeviceVoice) return null;
  const toggle = (el: HTMLElement) => {
    if (narration.speaking) return narration.stop();
    if (el.closest('[data-sound="off"]')) return;
    narration.speak([{ speaker: slug ? CREW[slug].name : null, speakerSlug: slug ?? null, text }]);
  };
  return (
    <button type="button" onClick={(e) => toggle(e.currentTarget)} aria-label={narration.speaking ? "Stop reading" : "Read this to me"} className="grid size-14 shrink-0 place-items-center rounded-full bg-white text-2xl shadow-[inset_0_0_0_3px_rgb(135_215_250/0.8)]">
      <span aria-hidden="true">{narration.speaking ? "⏹️" : "🔈"}</span>
    </button>
  );
}

/**
 * The heading of each step. It takes the focus when a step opens, so keyboard
 * and screen reader users always land on what is new.
 */
export function StepHeading({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return <h2 ref={ref} tabIndex={-1} className="scroll-mt-6 text-[1.6rem] leading-tight tab:text-[2rem]">{children}</h2>;
}

/** A Crew member with something to say. */
export function CrewTalk({ slug, children, read, size = 130 }: { slug: CrewSlug; children: ReactNode; read: string; size?: number }) {
  return (
    <div className="flex items-end gap-3 tab:gap-4">
      <CrewCharacter slug={slug} size={size} className="shrink-0" />
      <div className="mb-3 flex min-w-0 flex-1 items-center gap-3 rounded-[1.5rem] rounded-bl-md bg-gua-pale-yellow p-4">
        <div className="min-w-0 flex-1">
          <p className="font-extrabold text-gua-academy-soft">{CREW[slug].name}</p>
          <div className="text-lg font-semibold tab:text-xl">{children}</div>
        </div>
        <ListenButton text={read} slug={slug} />
      </div>
    </div>
  );
}

/** What just happened, said kindly. Shown in words as well as color. */
export function Feedback({ ok, children }: { ok: boolean; children: ReactNode }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (children) ref.current?.scrollIntoView({ block: "nearest" });
  }, [children]);
  return (
    <p ref={ref} role="status" className={`scroll-mb-40 rounded-[1.25rem] text-lg font-bold tab:scroll-mb-28 ${children ? "p-4" : ""} ${ok ? "bg-[#e3f7e8] text-gua-success-ink" : "bg-gua-pale-yellow"}`}>
      {children}
    </p>
  );
}

export type Mark = "good" | "try" | null;
const MARK: Record<"good" | "try" | "plain", string> = {
  good: "bg-[#e3f7e8] ring-gua-success",
  try: "bg-gua-pale-yellow ring-gua-sun",
  plain: "bg-gua-soft-blue/60 ring-transparent hover:ring-gua-baby",
};

/** A big picture button. The mark is written under the words, never shown by color alone. */
export function PictureButton({ icon, label, mark = null, goodText = "Good choice", pressed, disabled, onClick, children }: { icon?: string; label: string; mark?: Mark; goodText?: string; pressed?: boolean; disabled?: boolean; onClick: () => void; children?: ReactNode }) {
  return (
    <button type="button" aria-pressed={pressed} disabled={disabled} onClick={onClick}
      className={`flex h-full min-h-20 w-full items-center gap-3 rounded-[1.25rem] p-4 text-left text-lg font-bold ring-4 transition tab:min-h-36 tab:flex-col tab:justify-center tab:text-center ${MARK[mark ?? "plain"]}`}>
      {children ?? <span aria-hidden="true" className="text-4xl tab:text-5xl">{icon}</span>}
      <span>
        {label}
        {mark && <span className={`block text-base font-extrabold ${mark === "good" ? "text-gua-success-ink" : "text-gua-academy-soft"}`}>{mark === "good" ? `✓ ${goodText}` : "Try another one"}</span>}
      </span>
    </button>
  );
}

/**
 * One question with picture answers. A child can try as many times as they
 * like. Once a good answer is found, its reason shows and the next step opens.
 */
export function ChoiceStep({ question, heading, seed, nextLabel = "Next", onNext, onGood }: { question: Pick<Question, "icon" | "text" | "choices">; heading?: ReactNode; seed: string; nextLabel?: string; onNext: () => void; onGood?: () => void }) {
  const choices = useMemo(() => stableShuffle(question.choices, seed), [question, seed]);
  const [tried, setTried] = useState<Choice[]>([]);
  const last = tried.at(-1);
  const solved = tried.some((c) => c.good);
  const choose = (c: Choice) => {
    if (c.good && !solved) onGood?.();
    setTried((t) => [...t.filter((x) => x !== c), c]);
  };
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <span aria-hidden="true" className="text-5xl tab:text-6xl">{question.icon}</span>
        <div className="min-w-0 flex-1">
          <StepHeading>{heading ?? question.text}</StepHeading>
        </div>
        <ListenButton text={`${question.text} ${choices.map((c) => c.label).join(". ")}`} />
      </div>
      <ul className="grid gap-3 tab:grid-cols-3">
        {choices.map((c) => (
          <li key={c.label}>
            <PictureButton icon={c.icon} label={c.label} pressed={tried.includes(c)} mark={tried.includes(c) ? (c.good ? "good" : "try") : null} onClick={() => choose(c)} />
          </li>
        ))}
      </ul>
      <Feedback ok={!!last?.good}>{last?.why}</Feedback>
      {solved && <p className="text-center"><AcademyActionButton type="button" onClick={onNext}>{nextLabel}</AcademyActionButton></p>}
    </div>
  );
}

/** The welcome card, the game itself, and the "You did it" card. */
export function GameFrame({ info, readAloud, rate, children }: { info: GameInfo; readAloud: boolean; rate: number; children: (game: { seed: string; finish: () => void }) => ReactNode }) {
  const [screen, setScreen] = useState<"welcome" | "play" | "done">("welcome");
  const [seed, setSeed] = useState("first");
  const settings = useMemo(() => ({ readAloud, rate }), [readAloud, rate]);
  const start = () => {
    setSeed(String(Date.now()));
    setScreen("play");
  };
  return (
    <ReadContext value={settings}>
      {screen === "welcome" && (
        <section aria-label="How to play" className="gua-card space-y-5 p-5 tab:p-7">
          <CrewTalk slug={info.host} size={180} read={`${info.hello} ${info.how.join(" ")}`}>{info.hello}</CrewTalk>
          <ol className="grid gap-3 tab:grid-cols-3">
            {info.how.map((step, i) => (
              <li key={step} className="flex items-center gap-3 rounded-[1.25rem] bg-gua-soft-blue/60 p-4 text-lg font-bold">
                <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-gua-academy text-white">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
          <p className="text-center text-gua-academy-soft">No timers and no losing. Take all the time you need.</p>
          <p className="text-center"><AcademyActionButton type="button" icon="play" onClick={start}>Start the game</AcademyActionButton></p>
        </section>
      )}
      {screen === "play" && <div key={seed}>{children({ seed, finish: () => setScreen("done") })}</div>}
      {screen === "done" && (
        <section aria-label="Game finished" className="gua-card relative space-y-5 overflow-hidden p-5 text-center tab:p-7">
          <div aria-hidden="true" className="confetti pointer-events-none absolute inset-0">
            {Array.from({ length: 20 }, (_, i) => (
              <span key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 8) * 0.15}s`, background: ["var(--color-gua-sun)", "var(--color-gua-sky)", "var(--color-gua-pink)", "var(--color-gua-lavender)"][i % 4] }} />
            ))}
          </div>
          <StepHeading>You did it!</StepHeading>
          <div className="mx-auto max-w-2xl text-left">
            <CrewTalk slug={info.host} size={180} read={`You did it! ${info.learned} Try it for real. ${info.tryIt}`}>
              {info.learned}
              <span className="mt-2 block"><b>Try it for real:</b> {info.tryIt}</span>
            </CrewTalk>
          </div>
          <div className="flex flex-wrap justify-center gap-4">
            <AcademyActionButton type="button" onClick={start}>Play again</AcademyActionButton>
            <AcademyButton tone="white" href="/student/games">More games</AcademyButton>
          </div>
        </section>
      )}
    </ReadContext>
  );
}

/** The card a game is played on, with progress in words at the top. */
export function GameBoard({ done, total, label, children }: { done: number; total: number; label: string; children: ReactNode }) {
  return (
    <section aria-label="Game" className="gua-card space-y-5 p-5 tab:p-7">
      <div className="space-y-2">
        <p className="font-extrabold text-gua-academy-soft">{label}</p>
        <ProgressBar value={done} max={total} label={label} />
      </div>
      {children}
    </section>
  );
}
