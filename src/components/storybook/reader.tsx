"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { BookCharacter } from "@/lib/catalog";
import type { StoryPage } from "@/lib/storybook";
import { Scene } from "./scene";
import { useNarration, type Part } from "./use-narration";

type Props = {
  title: string;
  isSample: boolean;
  pages: StoryPage[];
  characters: BookCharacter[];
  startPage: number;
  quizHref: string;
  challengeHref: string | null;
  exitHref: string;
  /** Saves the reading position. Called after each page turn. */
  save: (page: number, total: number, finished: boolean) => Promise<unknown>;
  /** From the child's learning profile: start in read-to-me mode, at this narration speed. */
  readToMeFirst?: boolean;
  narrationRate?: number;
};

const SPEEDS = [
  { label: "Slow", rate: 0.75 },
  { label: "Normal", rate: 0.95 },
  { label: "Fast", rate: 1.15 },
];
const SIZES = ["text-lg", "text-xl", "text-2xl", "text-3xl"];

/**
 * The interactive storybook reader: one page at a time, full screen on
 * request, read-to-me or read-by-myself, highlighted words while narrating,
 * decision moments with kind retries, and the place saved after every page.
 */
export function StoryReader({ title, isSample, pages, characters, startPage, quizHref, challengeHref, exitHref, save, readToMeFirst = false, narrationRate }: Props) {
  const total = pages.length;
  const [index, setIndex] = useState(() => Math.min(Math.max(startPage, 1), total) - 1);
  const [direction, setDirection] = useState<"next" | "back">("next");
  const [readToMe, setReadToMe] = useState(readToMeFirst);
  // The saved narration speed picks the closest of the reader's speeds.
  const [speed, setSpeed] = useState(() =>
    narrationRate === undefined ? 1 : SPEEDS.reduce((best, s, i) => (Math.abs(s.rate - narrationRate) < Math.abs(SPEEDS[best].rate - narrationRate) ? i : best), 0),
  );
  const [size, setSize] = useState(1);
  const [showTranscript, setShowTranscript] = useState(false);
  const [choices, setChoices] = useState<Record<number, number[]>>({});
  const [, startSaving] = useTransition();
  const root = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);
  const narration = useNarration(SPEEDS[speed].rate);

  const names = useMemo(() => Object.fromEntries(characters.map((c) => [c.slug, c.name])), [characters]);
  const page = pages[index];
  const content = page.content;

  const parts: Part[] = useMemo(() => {
    const list: Part[] = [];
    if (content.title) list.push({ speaker: null, speakerSlug: null, text: content.title });
    if (content.narration) list.push({ speaker: null, speakerSlug: null, text: content.narration });
    for (const l of content.lines) list.push({ speaker: names[l.speaker] ?? l.speaker, speakerSlug: l.speaker, text: l.text });
    if (content.decision) list.push({ speaker: null, speakerSlug: null, text: content.decision.prompt });
    return list;
  }, [content, names]);

  const picked = choices[index] ?? [];
  const solvedDecision = !content.decision || picked.some((i) => content.decision!.choices[i]?.best);

  const go = useCallback(
    (to: number) => {
      if (to < 0 || to >= total || to === index) return;
      narration.stop();
      setDirection(to > index ? "next" : "back");
      setIndex(to);
      const finished = to === total - 1;
      startSaving(() => void save(to + 1, total, finished));
    },
    [index, total, narration, save],
  );

  // Read-to-me reads each page aloud as it opens. A decision waits for the reader.
  useEffect(() => {
    if (readToMe && narration.available) narration.speak(parts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, readToMe, narration.available]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("button, input, select, textarea")) return;
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index]);

  const toggleFullScreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void root.current?.requestFullscreen?.();
  };

  const speakingSlug = narration.partIndex !== null ? parts[narration.partIndex]?.speakerSlug : null;
  const isLast = index === total - 1;

  const highlight = (text: string, partNo: number) => {
    if (narration.partIndex !== partNo) return text;
    const at = narration.wordAt;
    if (!at) return <mark className="rounded bg-sun/40 text-inherit">{text}</mark>;
    return (
      <span className="rounded bg-sun/20">
        {text.slice(0, at.start)}
        <mark className="rounded bg-sun text-inherit">{text.slice(at.start, at.end)}</mark>
        {text.slice(at.end)}
      </span>
    );
  };

  let partNo = 0;
  const nextPart = () => partNo++;

  return (
    <div ref={root} className="gua-sky-fullscreen group flex min-h-[calc(100dvh-6rem)] flex-col gap-4 p-1 [&:fullscreen]:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* On desktop the shell's stars and avatar float over the top right corner, so the title row
            leaves room for them and the reading options go underneath. Full screen hides them. */}
        <div className="flex items-center gap-3 desk:group-[:not(:fullscreen)]:min-h-[84px] desk:group-[:not(:fullscreen)]:w-full desk:group-[:not(:fullscreen)]:pr-[340px]">
          <Link href={exitHref} className="flex min-h-11 items-center rounded-full bg-white px-4 font-bold text-royal shadow-card">← Library</Link>
          <h1 className="font-display text-xl text-royal sm:text-2xl">{title}</h1>
          {isSample && <span className="rounded-full bg-sun/30 px-3 py-1 text-xs font-bold text-ink">Sample story</span>}
        </div>
        <div role="toolbar" aria-label="Reading options" className="flex flex-wrap items-center gap-2">
          <div role="radiogroup" aria-label="Reading mode" className="flex rounded-full bg-white p-1 shadow-card">
            <button type="button" role="radio" aria-checked={!readToMe} onClick={() => { setReadToMe(false); narration.stop(); }} className={`min-h-11 rounded-full px-4 font-bold ${!readToMe ? "bg-royal text-white" : "text-navy"}`}>
              Read by myself
            </button>
            <button type="button" role="radio" aria-checked={readToMe} disabled={!narration.available} onClick={() => setReadToMe(true)} className={`min-h-11 rounded-full px-4 font-bold disabled:opacity-40 ${readToMe ? "bg-royal text-white" : "text-navy"}`}>
              Read to me
            </button>
          </div>
          {readToMe && (
            <button type="button" onClick={() => (narration.speaking ? narration.stop() : narration.speak(parts))} className="min-h-11 rounded-full bg-white px-4 font-bold text-navy shadow-card">
              {narration.speaking ? "⏸ Pause" : "▶ Play"}
            </button>
          )}
          <label className="flex min-h-11 items-center gap-2 rounded-full bg-white px-3 text-sm font-bold text-navy shadow-card">
            Speed
            <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="bg-transparent">
              {SPEEDS.map((s, i) => <option key={s.label} value={i}>{s.label}</option>)}
            </select>
          </label>
          <div className="flex rounded-full bg-white shadow-card" role="group" aria-label="Text size">
            <button type="button" aria-label="Smaller text" disabled={size === 0} onClick={() => setSize(size - 1)} className="min-h-11 min-w-11 rounded-full font-bold disabled:opacity-40">A−</button>
            <button type="button" aria-label="Bigger text" disabled={size === SIZES.length - 1} onClick={() => setSize(size + 1)} className="min-h-11 min-w-11 rounded-full text-lg font-bold disabled:opacity-40">A+</button>
          </div>
          <button type="button" aria-pressed={showTranscript} onClick={() => setShowTranscript(!showTranscript)} className="min-h-11 rounded-full bg-white px-4 font-bold text-navy shadow-card">Transcript</button>
          <button type="button" onClick={toggleFullScreen} className="min-h-11 rounded-full bg-white px-4 font-bold text-navy shadow-card">Full screen</button>
        </div>
      </div>
      {!narration.available && (
        <p className="text-sm text-ink-soft">Read to me needs a voice on this device. Recorded character voices are coming.</p>
      )}

      <div
        className="grid flex-1 gap-4 lg:grid-cols-[1fr_auto]"
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > 60) go(dx < 0 ? index + 1 : index - 1);
        }}
      >
        <article
          key={index}
          aria-live="polite"
          aria-label={`Page ${index + 1} of ${total}`}
          className={`book-page ${direction === "next" ? "book-page-next" : "book-page-back"} grid gap-5 rounded-[2rem] bg-white p-4 shadow-card sm:p-6 md:grid-cols-2`}
        >
          <Scene scene={content.scene} cast={content.cast} characters={characters} speaking={speakingSlug} />
          <div className={`space-y-4 ${SIZES[size]} leading-relaxed`}>
            {content.title && <h2 className="font-display text-3xl text-royal">{highlight(content.title, nextPart())}</h2>}
            {content.narration && <p>{highlight(content.narration, nextPart())}</p>}
            {content.lines.map((l, i) => {
              const c = characters.find((ch) => ch.slug === l.speaker);
              return (
                <p key={i} className="rounded-2xl bg-ivory p-3" style={{ borderLeft: `6px solid ${c?.color ?? "#1F2A4D"}` }}>
                  <span className="block text-sm font-bold uppercase tracking-wide" style={{ color: c?.color }}>{names[l.speaker] ?? l.speaker}</span>
                  {highlight(l.text, nextPart())}
                </p>
              );
            })}
            {content.tip && <p className="rounded-2xl bg-royal/10 p-3 font-bold text-royal">✨ {content.tip}</p>}
            {content.decision && (
              <fieldset className="space-y-3 rounded-2xl bg-sun/15 p-4">
                <legend className="font-display text-2xl text-ink">{highlight(content.decision.prompt, nextPart())}</legend>
                {content.decision.choices.map((choice, i) => {
                  const chosen = picked.includes(i);
                  const last = picked[picked.length - 1] === i;
                  return (
                    <div key={i}>
                      <button
                        type="button"
                        onClick={() => setChoices({ ...choices, [index]: [...picked.filter((p) => p !== i), i] })}
                        className={`min-h-14 w-full rounded-2xl px-4 py-3 text-left font-bold ring-2 ${chosen ? (choice.best ? "bg-leaf/20 ring-leaf" : "bg-white ring-coral/60") : "bg-white ring-transparent hover:ring-royal/40"}`}
                      >
                        {String.fromCharCode(65 + i)}. {choice.text}
                      </button>
                      {last && (
                        <p role="status" className="mt-2 rounded-2xl bg-white p-3">
                          {choice.response}
                          {!choice.best && <span className="mt-1 block font-bold text-royal">Let&apos;s think again. Try another choice!</span>}
                        </p>
                      )}
                    </div>
                  );
                })}
                {solvedDecision && picked.length > 0 && <p className="rounded-2xl bg-leaf/15 p-3 font-bold text-green-900">💡 {content.decision.why}</p>}
              </fieldset>
            )}
            {page.layout === "challenge" && (
              <div className="flex flex-wrap gap-3">
                <Link href={quizHref} className="inline-flex min-h-14 items-center rounded-full bg-gold px-6 font-bold text-ink shadow-card">Play the quiz games</Link>
                {challengeHref && <Link href={challengeHref} className="inline-flex min-h-14 items-center rounded-full bg-royal px-6 font-bold text-white shadow-card">Start the challenge</Link>}
              </div>
            )}
          </div>
        </article>

        {showTranscript && (
          <aside aria-label="Transcript" className="max-h-[70dvh] overflow-y-auto rounded-3xl bg-white p-5 shadow-card lg:w-80">
            <h2 className="font-display text-xl text-royal">Transcript</h2>
            <ol className="mt-3 space-y-3 text-sm">
              {pages.map((p) => (
                <li key={p.number} className={p.number === index + 1 ? "rounded-xl bg-sun/20 p-2" : "p-2"}>
                  <button type="button" onClick={() => go(p.number - 1)} className="font-bold text-royal underline">Page {p.number}</button>
                  {[p.content.title, p.content.narration].filter(Boolean).map((t) => <p key={t}>{t}</p>)}
                  {p.content.lines.map((l, i) => <p key={i}><b>{names[l.speaker] ?? l.speaker}:</b> {l.text}</p>)}
                  {p.content.decision && <p><b>Question:</b> {p.content.decision.prompt}</p>}
                </li>
              ))}
            </ol>
          </aside>
        )}
      </div>

      <nav aria-label="Pages" className="flex items-center justify-between gap-3">
        <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className="min-h-14 min-w-32 rounded-full bg-white px-6 text-lg font-bold text-royal shadow-card disabled:opacity-40">
          ← Back
        </button>
        <div className="flex-1">
          <div className="h-3 overflow-hidden rounded-full bg-white shadow-inner" aria-hidden="true">
            <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${((index + 1) / total) * 100}%` }} />
          </div>
          <p className="mx-auto mt-1 w-fit rounded-full bg-white px-3 py-0.5 text-center text-sm font-bold text-ink-soft">Page {index + 1} of {total}</p>
        </div>
        {isLast ? (
          <Link href={quizHref} className="inline-flex min-h-14 min-w-32 items-center justify-center rounded-full bg-gold px-6 text-lg font-bold text-ink shadow-card">Quiz →</Link>
        ) : (
          <button type="button" onClick={() => go(index + 1)} disabled={!solvedDecision && picked.length === 0} className="min-h-14 min-w-32 rounded-full bg-royal px-6 text-lg font-bold text-white shadow-card disabled:opacity-40">
            Next →
          </button>
        )}
      </nav>
    </div>
  );
}
