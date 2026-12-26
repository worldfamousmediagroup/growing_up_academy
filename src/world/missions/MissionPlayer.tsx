"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { clipUrl, loadVoiceClips, playVoiceClip, stopVoiceClip } from "@/lib/voices";
import { SpokenLine } from "../components/SpokenLine";
import { sayLine, sayLines, stopSpeaking } from "../speech";
import { basketTotal, CHARACTER_NAMES, checkStep, money, shuffled, type Mission, type MissionStep, type StepAnswer } from "./schema";

/**
 * Plays a mission one step at a time. The same player runs inside the 3D
 * world (as a panel over the scene) and on its own in Classic Mode, so every
 * mission always has a no-3D path. No timers, no scores, no fail screens:
 * a wrong choice gets a kind explanation and another try, with a hint after
 * two tries or whenever the child asks.
 */

export type SaveResult = { ok: boolean; correct?: boolean; finished?: boolean; first_time?: boolean; reason?: string };

type Props = {
  mission: Mission;
  /** The saved checkpoint to resume from. */
  startStep: number;
  finishedBefore: boolean;
  big: boolean;
  reducedMotion: boolean;
  soundOn: boolean;
  save: (step: string, answer: StepAnswer) => Promise<SaveResult>;
  restart: () => Promise<unknown>;
  onClose: () => void;
  /** 3D hooks: the current step (for the guide's animations and the camera) and the table setting. */
  onStep?: (step: MissionStep | null) => void;
  onPlaced?: (placements: Record<string, string>) => void;
  /** In the 3D world the guide says each line out loud as it appears, mouth moving in time. */
  talking?: boolean;
};

/** In the 3D world, lines are spoken by the guide character as they appear. */
const Talking = createContext(false);

/** The mission guide's character id, so each line plays in the guide's own recorded voice. */
const GuideVoice = createContext<string | null>(null);

function deviceSpeak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/["“”]/g, ""));
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
}

/** The guide's recorded voice when this line has one, otherwise the device's own voice. */
async function speak(text: string, on: boolean, guide: string | null) {
  if (!on || typeof window === "undefined") return;
  stopVoiceClip();
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  const url = clipUrl(await loadVoiceClips(), guide, text);
  if (url) playVoiceClip(url, 1, () => {}, () => deviceSpeak(text));
  else deviceSpeak(text);
}

export function MissionPlayer({ mission, startStep, finishedBefore, big, reducedMotion, soundOn, save, restart, onClose, onStep, onPlaced, talking = false }: Props) {
  const total = mission.steps.length;
  const speaker = CHARACTER_NAMES[mission.characters[0]] ?? "Your guide";
  const [index, setIndex] = useState(Math.min(Math.max(startStep, 0), total - 1));
  const [finished, setFinished] = useState<{ firstTime: boolean } | null>(null);
  const [offline, setOffline] = useState(false);
  const queue = useRef<{ step: string; answer: StepAnswer }[]>([]);
  const flushing = useRef(false);
  const finishing = useRef(false);
  const step = finished ? null : mission.steps[index];

  // A recorded line stops when the adventure closes.
  useEffect(() => stopVoiceClip, []);

  useEffect(() => {
    onStep?.(step);
  }, [step, onStep]);

  // Saves go out in order. If Wi-Fi drops, the child keeps playing and the
  // saves wait here until the next step tries again.
  const flush = useCallback(async () => {
    if (flushing.current) return null;
    flushing.current = true;
    let last: SaveResult | null = null;
    try {
      while (queue.current.length) {
        const next = queue.current[0];
        const res = await save(next.step, next.answer).catch(() => ({ ok: false, reason: "network" }) as SaveResult);
        if (!res.ok && (res.reason === "network" || res.reason === "session")) {
          setOffline(true);
          return null;
        }
        queue.current.shift();
        last = res;
      }
      setOffline(false);
      return last;
    } finally {
      flushing.current = false;
    }
  }, [save]);

  const complete = useCallback(
    async (answer: StepAnswer) => {
      if (!step) return;
      queue.current.push({ step: step.id, answer });
      if (index + 1 < total) {
        setIndex(index + 1);
        void flush();
        return;
      }
      // A second tap while the last save is on its way does nothing.
      if (finishing.current) {
        queue.current.pop();
        return;
      }
      finishing.current = true;
      const res = await flush();
      finishing.current = false;
      setFinished({ firstTime: res?.first_time ?? !finishedBefore });
    },
    [step, index, total, flush, finishedBefore],
  );

  const btn = `kid-btn inline-flex items-center justify-center gap-2 rounded-full font-semibold ${big ? "min-h-16 px-6 text-xl" : "min-h-12 px-5 text-lg"}`;

  if (finished) {
    return (
      <div className="space-y-4 text-center" data-testid="mission-finished">
        <p className={`mx-auto grid size-28 place-items-center rounded-full border-4 border-sun bg-sun/20 text-6xl ${reducedMotion ? "" : "animate-[bounce_1.2s_ease-in-out_2]"}`} aria-hidden="true">{mission.reward.icon}</p>
        <h2 id="world-panel-title" className="kid-font text-3xl font-semibold text-navy">{finished.firstTime ? `You earned the ${mission.reward.title}!` : "You did it again!"}</h2>
        <p className="text-xl text-ink">{finished.firstTime ? `${speaker} is so proud of you.` : mission.program === "charm-school" ? "Practice makes wonderful manners. Your stamp is already in your collection." : "Practice makes you even better. Your stamp is already in your collection."}</p>
        <div className="rounded-3xl border-2 border-sky/40 bg-sky/10 p-4 text-left">
          <p className="font-bold text-navy">{mission.follow_up.title}</p>
          <p className="mt-1 text-lg text-ink">{mission.follow_up.text}</p>
        </div>
        {offline && <p role="status" className="text-base text-ink-soft">We&apos;ll save your adventure as soon as you&apos;re back online.</p>}
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            className={`${btn} kid-btn-sky`}
            onClick={async () => {
              await restart();
              onPlaced?.({});
              setFinished(null);
              setIndex(0);
            }}
          >
            Play again
          </button>
          <button type="button" autoFocus className={`${btn} kid-btn-sun`} onClick={onClose}>Done</button>
        </div>
      </div>
    );
  }
  if (!step) return null;

  return (
    <div className="space-y-4" data-testid="mission-player" data-step={step.id}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="world-panel-title" className="kid-font text-2xl font-semibold text-navy">{mission.title}</h2>
        <p className="shrink-0 text-base font-bold text-ink-soft">
          <span className="sr-only">Step {index + 1} of {total}</span>
          <span aria-hidden="true">{index + 1} / {total}</span>
        </p>
      </div>
      <ol className="flex gap-1" aria-hidden="true">
        {mission.steps.map((s, i) => (
          <li key={s.id} className={`h-2 flex-1 rounded-full ${i < index ? "bg-sun" : i === index ? "bg-royal" : "bg-sky/25"}`} />
        ))}
      </ol>
      <Talking.Provider value={talking}>
      <GuideVoice.Provider value={mission.characters[0] ?? null}>
        <StepView key={step.id} step={step} btn={btn} soundOn={soundOn} reducedMotion={reducedMotion} speaker={speaker} onDone={complete} onPlaced={onPlaced} />
      </GuideVoice.Provider>
      </Talking.Provider>
      {offline && <p role="status" className="text-base text-ink-soft">No internet right now. Keep going, and we&apos;ll save when you&apos;re back online.</p>}
      <div className="flex flex-wrap justify-between gap-2 border-t border-sky/20 pt-3">
        <button
          type="button"
          className="min-h-12 rounded-full px-4 text-base font-bold text-navy underline"
          onClick={async () => {
            queue.current = [];
            await restart();
            onPlaced?.({});
            setIndex(0);
          }}
        >
          Start over
        </button>
        <button type="button" className="min-h-12 rounded-full px-4 text-base font-bold text-navy underline" onClick={onClose}>
          Take a break (your place is saved)
        </button>
      </div>
    </div>
  );
}

type StepProps = {
  step: MissionStep;
  btn: string;
  speaker: string;
  soundOn: boolean;
  reducedMotion: boolean;
  onDone: (answer: StepAnswer) => void;
  onPlaced?: (placements: Record<string, string>) => void;
};

function Say({ text, soundOn, speaker, auto = true }: { text: string; soundOn: boolean; speaker: string; auto?: boolean }) {
  const guide = useContext(GuideVoice);
  const talking = useContext(Talking) && !!guide;
  // In the 3D world the guide says the line as it appears (their mouth moves, the words light up).
  useEffect(() => {
    if (!auto || !talking || !guide) return;
    void sayLine(guide, text, soundOn);
    return () => stopSpeaking();
  }, [auto, talking, guide, text, soundOn]);
  return (
    <div className="flex items-start gap-3">
      <SpokenLine character={talking ? guide : null} text={text} speaker={speaker} className="flex-1" />
      {(soundOn || talking) && (
        <button
          type="button"
          aria-label={talking ? `Hear ${speaker} say it again` : "Read it to me"}
          className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-sky/40 bg-white text-2xl"
          onClick={() => void (talking && guide ? sayLine(guide, text, soundOn) : speak(text, true, guide))}
        >
          <span aria-hidden="true">{soundOn ? "🔊" : "💬"}</span>
        </button>
      )}
    </div>
  );
}

function Feedback({ tone, children }: { tone: "good" | "try"; children: React.ReactNode }) {
  return (
    <p role="status" className={`rounded-2xl border-2 p-3 text-lg ${tone === "good" ? "border-sun bg-sun/15 text-navy" : "border-sky/40 bg-sky/10 text-navy"}`}>
      <span aria-hidden="true">{tone === "good" ? "⭐ " : "💡 "}</span>
      {children}
    </p>
  );
}

function StepView(props: StepProps) {
  switch (props.step.type) {
    case "talk":
      return <TalkView {...props} step={props.step} />;
    case "pause":
      return <PauseView {...props} step={props.step} />;
    case "choose":
      return <ChooseView {...props} step={props.step} />;
    case "reflect":
      return <ReflectView {...props} step={props.step} />;
    case "place":
      return <PlaceView {...props} step={props.step} />;
    case "sequence":
      return <SequenceView {...props} step={props.step} />;
    case "sort":
      return <SortView {...props} step={props.step} />;
    case "shop":
      return <ShopView {...props} step={props.step} />;
  }
}

function TalkView({ step, btn, soundOn, speaker, onDone }: StepProps & { step: Extract<MissionStep, { type: "talk" }> }) {
  const [line, setLine] = useState(0);
  return (
    <>
      <Say text={step.lines[line]} soundOn={soundOn} speaker={speaker} />
      <div className="flex flex-wrap gap-3">
        {line > 0 && <button type="button" className={`${btn} kid-btn-sky`} onClick={() => setLine(line - 1)}>Back</button>}
        {line < step.lines.length - 1 ? (
          <button type="button" autoFocus className={`${btn} kid-btn-sun`} onClick={() => setLine(line + 1)}>Next</button>
        ) : (
          <button type="button" autoFocus className={`${btn} kid-btn-sun`} onClick={() => onDone({ kind: "none" })}>Next</button>
        )}
      </div>
    </>
  );
}

function PauseView({ step, btn, soundOn, speaker, reducedMotion, onDone }: StepProps & { step: Extract<MissionStep, { type: "pause" }> }) {
  const guide = useContext(GuideVoice);
  const talking = useContext(Talking) && !!guide;
  // Several lines: the guide says them one after another.
  useEffect(() => {
    if (!talking || !guide) return;
    void sayLines(guide, step.lines, soundOn);
    return () => stopSpeaking();
  }, [talking, guide, step.lines, soundOn]);
  return (
    <>
      {step.lines.map((l) => <Say key={l} text={l} soundOn={soundOn} speaker={speaker} auto={false} />)}
      <div className="grid place-items-center py-2" aria-hidden="true">
        <span className={`block size-20 rounded-full bg-sky/40 ${reducedMotion ? "" : "animate-[pulse_4s_ease-in-out_infinite]"}`} />
      </div>
      <button type="button" autoFocus className={`${btn} kid-btn-sun`} onClick={() => onDone({ kind: "none" })}>{step.button}</button>
    </>
  );
}

function ChooseView({ step, btn, soundOn, speaker, onDone }: StepProps & { step: Extract<MissionStep, { type: "choose" }> }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const [hint, setHint] = useState(false);
  const choice = step.choices.find((c) => c.id === picked);
  const right = !!choice && checkStep(step, { kind: "choice", choice: choice.id });
  return (
    <>
      <Say text={step.prompt} soundOn={soundOn} speaker={speaker} />
      <div className="grid gap-2" role="group" aria-label="Choices">
        {step.choices.map((c) => (
          <button
            key={c.id}
            type="button"
            disabled={right}
            aria-pressed={picked === c.id}
            className={`flex min-h-14 items-center gap-3 rounded-2xl border-2 px-4 py-2 text-left text-lg font-semibold text-navy ${picked === c.id ? (right ? "border-sun bg-sun/20" : "border-sky bg-sky/10") : "border-sky/30 bg-white hover:bg-sky/5"}`}
            onClick={() => {
              setPicked(c.id);
              if (!checkStep(step, { kind: "choice", choice: c.id })) setTries((t) => t + 1);
            }}
          >
            <span aria-hidden="true" className="text-2xl">{c.icon}</span>
            {c.text}
          </button>
        ))}
      </div>
      {choice && <Feedback tone={right ? "good" : "try"}>{choice.response}</Feedback>}
      {!right && (hint || tries >= 2) && <Feedback tone="try">Hint: {step.hint}</Feedback>}
      <div className="flex flex-wrap gap-3">
        {right ? (
          <button type="button" autoFocus className={`${btn} kid-btn-sun`} onClick={() => onDone({ kind: "choice", choice: choice!.id })}>Next</button>
        ) : (
          !hint && tries < 2 && <button type="button" className={`${btn} kid-btn-sky`} onClick={() => setHint(true)}>I&apos;d like a hint</button>
        )}
      </div>
    </>
  );
}

function ReflectView({ step, btn, soundOn, speaker, onDone }: StepProps & { step: Extract<MissionStep, { type: "reflect" }> }) {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <>
      <Say text={step.prompt} soundOn={soundOn} speaker={speaker} />
      <div className="grid gap-2 sm:grid-cols-3" role="group" aria-label="Choices">
        {step.choices.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={picked === c.id}
            className={`flex min-h-20 flex-col items-center justify-center gap-1 rounded-2xl border-2 p-3 text-lg font-semibold text-navy ${picked === c.id ? "border-sun bg-sun/20" : "border-sky/30 bg-white"}`}
            onClick={() => setPicked(c.id)}
          >
            <span aria-hidden="true" className="text-3xl">{c.icon}</span>
            {c.text}
          </button>
        ))}
      </div>
      {picked && <Feedback tone="good">{step.response}</Feedback>}
      {picked && <button type="button" autoFocus className={`${btn} kid-btn-sun`} onClick={() => onDone({ kind: "choice", choice: picked })}>Next</button>}
    </>
  );
}

/** Where each slot sits around the plate, from the child's side of the table. */
// Slots are sized and placed as a share of the table's width, so they never
// overlap, on a phone or on an iPad.
const SLOT_POS: Record<string, string> = {
  napkin: "left-[2%] top-1/2 -translate-y-1/2",
  left: "left-[18%] top-1/2 -translate-y-1/2",
  "right-inner": "left-[68%] top-1/2 -translate-y-1/2",
  "right-outer": "left-[84%] top-1/2 -translate-y-1/2",
  "top-right": "left-[76%] top-[2%]",
};

function PlaceView({ step, btn, soundOn, speaker, onDone, onPlaced }: StepProps & { step: Extract<MissionStep, { type: "place" }> }) {
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [holding, setHolding] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const [hint, setHint] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const done = step.items.every((i) => placed[i.id] === i.slot);
  const itemIn = (slot: string) => step.items.find((i) => placed[i.id] === slot);

  const put = (slot: string) => {
    const item = step.items.find((i) => i.id === holding);
    if (!item) {
      setNote("First tap a piece, then tap where it goes.");
      return;
    }
    if (item.slot === slot) {
      const next = { ...placed, [item.id]: slot };
      setPlaced(next);
      onPlaced?.(next);
      setHolding(null);
      setNote(null);
    } else {
      setTries((t) => t + 1);
      setNote(`Not quite! The ${item.label.split(",")[0].toLowerCase()} goes somewhere else. Try another spot.`);
    }
  };

  return (
    <>
      <Say text={step.prompt} soundOn={soundOn} speaker={speaker} />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Pieces to place">
        {step.items.filter((i) => !placed[i.id]).map((i) => (
          <button
            key={i.id}
            type="button"
            aria-pressed={holding === i.id}
            className={`flex min-h-14 items-center gap-2 rounded-2xl border-2 px-3 text-lg font-semibold text-navy ${holding === i.id ? "border-royal bg-royal/10 ring-4 ring-sun" : "border-sky/30 bg-white"}`}
            onClick={() => setHolding(i.id)}
          >
            <span aria-hidden="true" className="text-2xl">{i.icon}</span>
            {i.label}
          </button>
        ))}
      </div>
      <div className="relative mx-auto aspect-[2/1] w-full max-w-lg rounded-3xl border-4 border-white bg-sky/10 shadow-inner" role="group" aria-label="Your place at the table">
        <span aria-hidden="true" className="absolute left-1/2 top-1/2 aspect-square w-[28%] -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-sun bg-white" />
        {step.slots.map((s) => {
          const item = itemIn(s.id);
          return (
            <button
              key={s.id}
              type="button"
              aria-label={item ? `${s.label}: ${item.label}` : s.label}
              disabled={!!item}
              className={`absolute grid aspect-square w-[14%] place-items-center rounded-2xl border-2 border-dashed text-[clamp(1.25rem,4vw,2rem)] ${SLOT_POS[s.id] ?? ""} ${item ? "border-sun bg-sun/20" : holding ? "border-royal bg-white" : "border-sky/50 bg-white/70"}`}
              onClick={() => put(s.id)}
            >
              <span aria-hidden="true">{item ? item.icon : "?"}</span>
            </button>
          );
        })}
      </div>
      {note && !done && <Feedback tone="try">{note}</Feedback>}
      {!done && (hint || tries >= 2) && <Feedback tone="try">Hint: {step.hint}</Feedback>}
      {done && <Feedback tone="good">{step.explanation}</Feedback>}
      <div className="flex flex-wrap gap-3">
        {done ? (
          <button type="button" autoFocus className={`${btn} kid-btn-sun`} onClick={() => onDone({ kind: "placements", placements: placed })}>Next</button>
        ) : (
          !hint && tries < 2 && <button type="button" className={`${btn} kid-btn-sky`} onClick={() => setHint(true)}>I&apos;d like a hint</button>
        )}
      </div>
    </>
  );
}

function SequenceView({ step, btn, soundOn, speaker, onDone }: StepProps & { step: Extract<MissionStep, { type: "sequence" }> }) {
  const [order, setOrder] = useState<string[]>([]);
  const [tries, setTries] = useState(0);
  const [hint, setHint] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const cards = shuffled(step.items, step.id);
  const done = order.length === step.items.length;
  return (
    <>
      <Say text={step.prompt} soundOn={soundOn} speaker={speaker} />
      <ol className="grid gap-2" aria-label="Your order">
        {order.map((id, n) => {
          const it = step.items.find((i) => i.id === id)!;
          return (
            <li key={id} className="flex min-h-12 items-center gap-3 rounded-2xl border-2 border-sun bg-sun/15 px-3 text-lg font-semibold text-navy">
              <span className="grid size-8 place-items-center rounded-full bg-sun font-bold">{n + 1}</span>
              <span aria-hidden="true" className="text-2xl">{it.icon}</span>
              {it.text}
            </li>
          );
        })}
      </ol>
      {!done && (
        <div className="grid gap-2" role="group" aria-label={`What comes ${order.length === 0 ? "first" : "next"}?`}>
          {cards.filter((c) => !order.includes(c.id)).map((c) => (
            <button
              key={c.id}
              type="button"
              className="flex min-h-14 items-center gap-3 rounded-2xl border-2 border-sky/30 bg-white px-4 text-left text-lg font-semibold text-navy"
              onClick={() => {
                if (step.items[order.length].id === c.id) {
                  setOrder([...order, c.id]);
                  setNote(null);
                } else {
                  setTries((t) => t + 1);
                  setNote(order.length === 0 ? "Hmm, is that the very first thing? Try another one." : "Close! Something else comes before that.");
                }
              }}
            >
              <span aria-hidden="true" className="text-2xl">{c.icon}</span>
              {c.text}
            </button>
          ))}
        </div>
      )}
      {note && !done && <Feedback tone="try">{note}</Feedback>}
      {!done && (hint || tries >= 2) && <Feedback tone="try">Hint: {step.hint}</Feedback>}
      {done && <Feedback tone="good">{step.explanation}</Feedback>}
      <div className="flex flex-wrap gap-3">
        {done ? (
          <button type="button" autoFocus className={`${btn} kid-btn-sun`} onClick={() => onDone({ kind: "order", order })}>Next</button>
        ) : (
          !hint && tries < 2 && <button type="button" className={`${btn} kid-btn-sky`} onClick={() => setHint(true)}>I&apos;d like a hint</button>
        )}
      </div>
    </>
  );
}

/** Tap a card, then tap its group. Many cards can share a group. */
function SortView({ step, btn, soundOn, speaker, onDone }: StepProps & { step: Extract<MissionStep, { type: "sort" }> }) {
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [holding, setHolding] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const [hint, setHint] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const cards = shuffled(step.items, step.id);
  const done = step.items.every((i) => placed[i.id] === i.bin);
  const put = (bin: string) => {
    const item = step.items.find((i) => i.id === holding);
    if (!item) {
      setNote("First tap a card, then tap its group.");
      return;
    }
    if (item.bin === bin) {
      setPlaced({ ...placed, [item.id]: bin });
      setHolding(null);
      setNote(null);
    } else {
      setTries((t) => t + 1);
      setNote(`Hmm, think about the ${item.label.toLowerCase()} again. Try the other group.`);
    }
  };
  return (
    <>
      <Say text={step.prompt} soundOn={soundOn} speaker={speaker} />
      {!done && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Cards to sort">
          {cards.filter((i) => !placed[i.id]).map((i) => (
            <button
              key={i.id}
              type="button"
              aria-pressed={holding === i.id}
              className={`flex min-h-14 items-center gap-2 rounded-2xl border-2 px-3 text-lg font-semibold text-navy ${holding === i.id ? "border-royal bg-royal/10 ring-4 ring-sun" : "border-sky/30 bg-white"}`}
              onClick={() => setHolding(i.id)}
            >
              <span aria-hidden="true" className="text-2xl">{i.icon}</span>
              {i.label}
            </button>
          ))}
        </div>
      )}
      <div className={`grid gap-3 ${step.bins.length > 2 ? "sm:grid-cols-3" : "grid-cols-2"}`}>
        {step.bins.map((b) => {
          const inside = step.items.filter((i) => placed[i.id] === b.id);
          return (
            <div key={b.id} className="flex flex-col gap-2 rounded-3xl border-2 border-sky/30 bg-sky/5 p-3">
              <button
                type="button"
                disabled={done}
                className={`flex min-h-14 items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-3 text-lg font-bold text-navy ${holding ? "border-royal bg-white" : "border-sky/50 bg-white/70"}`}
                onClick={() => put(b.id)}
                aria-label={`Put it in: ${b.label}`}
              >
                <span aria-hidden="true" className="text-2xl">{b.icon}</span>
                {b.label}
              </button>
              <ul className="flex flex-wrap gap-1" aria-label={b.label}>
                {inside.map((i) => (
                  <li key={i.id} className="rounded-full bg-sun/20 px-2 py-1 text-base font-semibold text-navy">
                    <span aria-hidden="true">{i.icon} </span>
                    {i.label}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      {note && !done && <Feedback tone="try">{note}</Feedback>}
      {!done && (hint || tries >= 2) && <Feedback tone="try">Hint: {step.hint}</Feedback>}
      {done && <Feedback tone="good">{step.explanation}</Feedback>}
      <div className="flex flex-wrap gap-3">
        {done ? (
          <button type="button" autoFocus className={`${btn} kid-btn-sun`} onClick={() => onDone({ kind: "placements", placements: placed })}>Next</button>
        ) : (
          !hint && tries < 2 && <button type="button" className={`${btn} kid-btn-sky`} onClick={() => setHint(true)}>I&apos;d like a hint</button>
        )}
      </div>
    </>
  );
}

/** Fill a basket with pretend money: tap to add or take out, watch the total and what is left. */
function ShopView({ step, btn, soundOn, speaker, onDone }: StepProps & { step: Extract<MissionStep, { type: "shop" }> }) {
  const [basket, setBasket] = useState<string[]>([]);
  const [tries, setTries] = useState(0);
  const [hint, setHint] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const total = basketTotal(step, basket);
  const left = step.budget - total;
  const toggle = (id: string) => {
    setNote(null);
    setBasket((b) => (b.includes(id) ? b.filter((x) => x !== id) : [...b, id]));
  };
  const check = () => {
    const missing = step.items.filter((i) => i.need && !basket.includes(i.id));
    if (checkStep(step, { kind: "basket", basket })) {
      setDone(true);
      setNote(null);
      return;
    }
    setTries((t) => t + 1);
    if (total > step.budget) setNote(`Uh oh, that's ${money(total - step.budget)} more than we have. What could we put back?`);
    else if (missing.length) setNote(`Almost! We still need the ${missing.map((i) => i.label.toLowerCase()).join(" and the ")}.`);
  };
  return (
    <>
      <Say text={step.prompt} soundOn={soundOn} speaker={speaker} />
      <div className="grid grid-cols-3 gap-2 rounded-3xl border-2 border-sun bg-sun/10 p-3 text-center text-navy" role="status" aria-live="polite">
        <p><span className="block text-sm font-bold text-ink-soft">We have</span><span className="text-2xl font-bold">{money(step.budget)}</span></p>
        <p><span className="block text-sm font-bold text-ink-soft">In the basket</span><span className="text-2xl font-bold">{money(total)}</span></p>
        <p><span className="block text-sm font-bold text-ink-soft">Left</span><span className={`text-2xl font-bold ${left < 0 ? "text-gua-pink-ink" : ""}`}>{left < 0 ? `-${money(-left)}` : money(left)}</span></p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Things in the store">
        {step.items.map((i) => {
          const inBasket = basket.includes(i.id);
          return (
            <button
              key={i.id}
              type="button"
              disabled={done}
              aria-pressed={inBasket}
              className={`flex min-h-14 items-center gap-3 rounded-2xl border-2 px-3 text-left text-lg font-semibold text-navy ${inBasket ? "border-sun bg-sun/20" : "border-sky/30 bg-white"}`}
              onClick={() => toggle(i.id)}
            >
              <span aria-hidden="true" className="text-2xl">{i.icon}</span>
              <span className="flex-1">{i.label}</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-base font-bold">{money(i.price)}</span>
              <span aria-hidden="true">{inBasket ? "🛒" : "+"}</span>
            </button>
          );
        })}
      </div>
      {note && !done && <Feedback tone="try">{note}</Feedback>}
      {!done && (hint || tries >= 2) && <Feedback tone="try">Hint: {step.hint}</Feedback>}
      {done && <Feedback tone="good">{step.explanation}</Feedback>}
      <div className="flex flex-wrap gap-3">
        {done ? (
          <button type="button" autoFocus className={`${btn} kid-btn-sun`} onClick={() => onDone({ kind: "basket", basket })}>Next</button>
        ) : (
          <>
            <button type="button" className={`${btn} kid-btn-sun`} disabled={basket.length === 0} onClick={check}>Check my basket</button>
            {!hint && tries < 2 && <button type="button" className={`${btn} kid-btn-sky`} onClick={() => setHint(true)}>I&apos;d like a hint</button>}
          </>
        )}
      </div>
    </>
  );
}
