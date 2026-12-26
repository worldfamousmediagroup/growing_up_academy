"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { BookCharacter } from "@/lib/catalog";
import type { Picture, Quiz, StoryPage } from "@/lib/storybook";
import { BookPicture } from "./picture";
import { QuizCard, ReadAloud } from "./quiz";
import { Scene } from "./scene";
import { useNarration, type Part } from "./use-narration";
import { activityLines } from "@/lib/voices";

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
  /** An illustrated edition: painted pages, activities inside the book and a certificate at the end. */
  book?: IllustratedBook;
};

export type IllustratedBook = {
  /** Where its pictures and recordings are served, ending in a slash. */
  files: string;
  cover: Picture;
  /** Pages in the whole book. A preview is given fewer pages than this. */
  pageCount: number;
  /** Recordings that exist, like "page-05.mp3". */
  audio: string[];
  quizzes: Quiz[];
  /** Activities this child has tried, and the ones they solved. */
  tried: string[];
  solved: string[];
  record?: (activityId: string, solved: boolean) => Promise<unknown>;
  readerName: string;
  /** When the certificate was earned (ISO date), if it already was. */
  earnedAt: string | null;
};

/** Two pages side by side need about this much room. */
const WIDE = "(min-width: 1180px)";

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
export function StoryReader({ title, isSample, pages, characters, startPage, quizHref, challengeHref, exitHref, save, readToMeFirst = false, narrationRate, book }: Props) {
  const readable = pages.length;
  const total = book?.pageCount ?? readable;
  const [index, setIndex] = useState(() => Math.min(Math.max(startPage, 1), readable) - 1);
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
  const pageArea = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);
  const narration = useNarration(SPEEDS[speed].rate);

  const names = useMemo(() => Object.fromEntries(characters.map((c) => [c.slug, c.name])), [characters]);

  // Two pages at a time, like the printed book: the cover beside page 1, then 2 and 3, 4 and 5.
  const [wide, setWide] = useState(false);
  const [wantsTwo, setWantsTwo] = useState(true);
  useEffect(() => {
    const query = window.matchMedia(WIDE);
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const two = !!book && wide && wantsTwo;
  const left = two ? index - 1 + (index % 2) : index;
  const shown = two ? [left, left + 1] : [index];
  const lastShown = Math.min(shown[shown.length - 1], total - 1);

  const [tried, setTried] = useState<string[]>(book?.tried ?? []);
  const [solved, setSolved] = useState<string[]>(book?.solved ?? []);
  const onActivity = (id: string, ok: boolean) => {
    void book?.record?.(id, ok);
    setTried((t) => (t.includes(id) ? t : [...t, id]));
    if (ok) setSolved((t) => (t.includes(id) ? t : [...t, id]));
  };

  const page = pages[index];
  const content = page.content;

  /** What a painted page says, run by run, or its own recording. */
  const paintedParts = (at: number): Part[] => {
    const p = pages[at];
    if (!p || !book) return [];
    const recording = `page-${String(p.number).padStart(2, "0")}.mp3`;
    const quiz = p.content.activity ? book.quizzes[p.content.activity - 1] : undefined;
    const told = (text: string): Part => ({ speaker: null, speakerSlug: null, text });
    const runs = quiz
      ? activityLines(quiz).map(told)
      : [
          ...(p.content.title ? [told(p.content.title)] : []),
          ...(p.content.paras ?? []).flat().map((r) => ({ speaker: r.s ? (names[r.s] ?? r.s) : null, speakerSlug: r.s ?? null, text: r.t })),
        ];
    if (book.audio.includes(recording)) return [{ speaker: null, speakerSlug: null, text: runs.map((r) => r.text).join(" "), clip: `${book.files}${recording}` }];
    return runs;
  };

  const parts: Part[] = useMemo(() => {
    if (book) return shown.flatMap(paintedParts);
    const list: Part[] = [];
    if (content.title) list.push({ speaker: null, speakerSlug: null, text: content.title });
    if (content.narration) list.push({ speaker: null, speakerSlug: null, text: content.narration });
    for (const l of content.lines) list.push({ speaker: names[l.speaker] ?? l.speaker, speakerSlug: l.speaker, text: l.text });
    if (content.decision) list.push({ speaker: null, speakerSlug: null, text: content.decision.prompt });
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, names, index, two]);
  // The painted books have few recordings so far; without a device voice there is nothing to read them with.
  const canRead = book ? narration.available || book.audio.length > 0 : narration.available;

  const picked = choices[index] ?? [];
  const solvedDecision = !content.decision || picked.some((i) => content.decision!.choices[i]?.best);

  const go = useCallback(
    (to: number) => {
      if (to < 0 || to >= readable || to === index) return;
      narration.stop();
      setDirection(to > index ? "next" : "back");
      setIndex(to);
      // With two pages open, the last one may be on the right.
      const finished = to >= total - 1 || (two && to - 1 + (to % 2) + 1 >= total - 1);
      startSaving(() => void save(to + 1, total, finished));
    },
    [index, readable, total, two, narration, save],
  );

  // Read-to-me reads each page aloud as it opens. A decision waits for the reader.
  useEffect(() => {
    if (readToMe && canRead) narration.speak(parts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, two, readToMe, narration.available, narration.hasDeviceVoice]);

  // Next is always in reach, so a page can be turned halfway down: the new one still opens at its top.
  useEffect(() => {
    const area = pageArea.current;
    if (area && area.getBoundingClientRect().top < 0) area.scrollIntoView({ block: "start", behavior: "instant" });
  }, [index]);

  // The next picture is fetched early, so a page turn never waits. The rest of the book is not.
  useEffect(() => {
    for (const at of [lastShown + 1, lastShown + 2]) {
      const file = pages[at]?.content.picture?.file;
      if (book && file) new Image().src = `${book.files}${file}`;
    }
  }, [book, lastShown, pages]);

  const nextIndex = shown[shown.length - 1] + 1;
  const backIndex = two ? Math.max(left - 2, 0) : index - 1;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("button, input, select, textarea")) return;
      if (e.key === "ArrowRight") go(nextIndex);
      if (e.key === "ArrowLeft") go(backIndex);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, nextIndex, backIndex]);

  const toggleFullScreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void root.current?.requestFullscreen?.();
  };

  const speakingSlug = narration.partIndex !== null ? parts[narration.partIndex]?.speakerSlug : null;
  const isLast = lastShown === total - 1;
  const previewOver = !!book && readable < total && nextIndex >= readable;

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

  /** Moves the numbering past a page that plays as one recording. */
  const hasRecording = (at: number) => !!book && !!pages[at] && book.audio.includes(`page-${String(pages[at].number).padStart(2, "0")}.mp3`);

  let partNo = 0;
  const nextPart = () => partNo++;

  const paintedPage = (at: number) => {
    if (!book) return null;
    const shell = "space-y-4 rounded-[2rem] bg-white p-4 shadow-card sm:p-5";
    if (at < 0) {
      return (
        <div key="cover" className={shell}>
          <BookPicture files={book.files} picture={book.cover} square eager className="mx-auto max-w-[34rem]" />
          <p className="text-center font-display text-3xl text-royal">{title}</p>
        </div>
      );
    }
    if (at >= total) {
      return (
        <div key="end" className={`${shell} flex flex-col items-center justify-center text-center`}>
          <p className="font-display text-5xl text-royal">The end</p>
          <p className="text-xl">Who would you like to say good morning to?</p>
          <Link href={exitHref} className="inline-flex min-h-14 items-center rounded-full bg-gold px-6 font-bold text-ink shadow-card">Back to the library</Link>
        </div>
      );
    }
    const p = pages[at];
    if (!p) return <PreviewEnd key="preview-end" className={shell} exitHref={exitHref} />;
    const c = p.content;
    const quiz = c.activity ? book.quizzes[c.activity - 1] : undefined;
    const label = `Page ${p.number} of ${total}`;
    if (quiz) {
      nextPart();
      return (
        <section key={p.number} aria-label={label} className={`space-y-3 ${SIZES[size]}`}>
          <p className="w-fit rounded-full bg-sun/40 px-4 py-1 text-base font-bold text-ink">Activity {c.activity} of {book.quizzes.length}</p>
          <ReadAloud.Provider value={readToMe ? SPEEDS[speed].rate : null}>
            <QuizCard quiz={quiz} number={c.activity!} solved={solved.includes(quiz.id)} onResult={(ok) => onActivity(quiz.id, ok)} files={book.files} />
          </ReadAloud.Provider>
        </section>
      );
    }
    if (p.layout === "certificate") {
      nextPart();
      return (
        <BookCertificate key={p.number} label={label} className={shell} title={title} book={book} picture={c.picture} tried={tried} pages={pages} go={go} exitHref={exitHref} />
      );
    }
    const recorded = hasRecording(at);
    if (recorded) nextPart();
    return (
      <section key={p.number} aria-label={label} className={`${shell} ${two ? "" : "md:grid md:grid-cols-[3fr_2fr] md:items-start md:gap-5 md:space-y-0"}`}>
        {c.picture && <BookPicture files={book.files} picture={c.picture} eager className={two ? "" : "md:sticky md:top-4"} />}
        <div className={`space-y-3 ${SIZES[size]} leading-relaxed`}>
          {c.title && <h2 className="font-display text-2xl text-royal">{c.title}</h2>}
          {(c.paras ?? []).map((runs, i) => (
            <p key={i} className={runs.length === 1 && /^[A-Z]{3,}\.$/.test(runs[0].t) ? "font-display text-4xl font-bold text-red-700" : "whitespace-pre-line"}>
              {runs.map((run, j) => <span key={j}>{recorded ? run.t : highlight(run.t, nextPart())}</span>)}
            </p>
          ))}
          {p.layout === "challenge" && challengeHref && (
            <Link href={challengeHref} className="inline-flex min-h-14 items-center rounded-full bg-royal px-6 text-xl font-bold text-white shadow-card">Start the challenge</Link>
          )}
        </div>
      </section>
    );
  };

  return (
    <div ref={root} className="gua-sky-fullscreen group flex flex-col gap-4 p-1 desk:min-h-[calc(100dvh-10rem)] [&:fullscreen]:overflow-y-auto [&:fullscreen]:p-6">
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
            <button type="button" role="radio" aria-checked={readToMe} disabled={!canRead} onClick={() => setReadToMe(true)} className={`min-h-11 rounded-full px-4 font-bold disabled:opacity-40 ${readToMe ? "bg-royal text-white" : "text-navy"}`}>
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
          {book && wide && (
            <button type="button" aria-pressed={wantsTwo} onClick={() => setWantsTwo(!wantsTwo)} className={`min-h-11 rounded-full px-4 font-bold shadow-card ${wantsTwo ? "bg-royal text-white" : "bg-white text-navy"}`}>Two pages</button>
          )}
          <button type="button" aria-pressed={showTranscript} onClick={() => setShowTranscript(!showTranscript)} className="min-h-11 rounded-full bg-white px-4 font-bold text-navy shadow-card">Transcript</button>
          <button type="button" onClick={toggleFullScreen} className="min-h-11 rounded-full bg-white px-4 font-bold text-navy shadow-card">Full screen</button>
        </div>
      </div>
      {!canRead && (
        <p className="text-sm text-ink-soft">Read to me needs a voice on this device. Recorded character voices are coming.</p>
      )}

      <div
        ref={pageArea}
        className="grid flex-1 scroll-mt-4 gap-4 lg:grid-cols-[1fr_auto] [&_:is(a,button,select)]:scroll-mb-28 max-tab:[&_:is(a,button,select)]:scroll-mb-48"
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > 60) go(dx < 0 ? nextIndex : backIndex);
        }}
      >
        {book ? (
          <article
            key={two ? left : index}
            aria-live="polite"
            aria-label={two ? `Pages ${Math.max(left + 1, 1)} and ${Math.min(left + 2, total)} of ${total}` : `Page ${index + 1} of ${total}`}
            className={`book-page ${direction === "next" ? "book-page-next" : "book-page-back"} grid items-stretch gap-4 ${two ? "grid-cols-2" : ""}`}
          >
            {shown.map(paintedPage)}
          </article>
        ) : (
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
        )}

        {showTranscript && (
          <aside aria-label="Transcript" className="max-h-[70dvh] overflow-y-auto rounded-3xl bg-white p-5 shadow-card lg:w-80">
            <h2 className="font-display text-xl text-royal">Transcript</h2>
            <ol className="mt-3 space-y-3 text-sm">
              {pages.map((p) => (
                <li key={p.number} className={shown.includes(p.number - 1) ? "rounded-xl bg-sun/20 p-2" : "p-2"}>
                  <button type="button" onClick={() => go(p.number - 1)} className="font-bold text-royal underline">Page {p.number}</button>
                  {[p.content.title, p.content.narration].filter(Boolean).map((t) => <p key={t}>{t}</p>)}
                  {p.content.picture && <p className="italic">Picture: {p.content.picture.alt}</p>}
                  {(p.content.paras ?? []).map((runs, i) => <p key={i} className="whitespace-pre-line">{runs.map((x) => x.t).join("")}</p>)}
                  {book && p.content.activity && <p><b>Activity:</b> {book.quizzes[p.content.activity - 1]?.title}. {book.quizzes[p.content.activity - 1]?.prompt}</p>}
                  {p.content.lines.map((l, i) => <p key={i}><b>{names[l.speaker] ?? l.speaker}:</b> {l.text}</p>)}
                  {p.content.decision && <p><b>Question:</b> {p.content.decision.prompt}</p>}
                </li>
              ))}
            </ol>
          </aside>
        )}
      </div>

      {/* Always in view, however long the page is. On phones it sits above the academy's own bottom bar. */}
      <nav
        aria-label="Pages"
        className="sticky bottom-3 z-10 flex items-center justify-between gap-3 rounded-full border-[3px] border-gua-baby bg-white p-2 shadow-[0_8px_24px_rgb(16_45_128/0.25)] max-tab:group-[:not(:fullscreen)]:bottom-[calc(5.75rem+env(safe-area-inset-bottom))]"
      >
        <button type="button" onClick={() => go(backIndex)} disabled={index === 0 || (two && left < 0)} className="min-h-14 min-w-24 tab:min-w-32 rounded-full bg-white px-4 tab:px-6 text-lg font-bold text-royal shadow-card disabled:opacity-40">
          ← Back
        </button>
        <div className="flex-1">
          <div className="h-3 overflow-hidden rounded-full bg-gua-soft-blue shadow-inner" aria-hidden="true">
            <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${((lastShown + 1) / total) * 100}%` }} />
          </div>
          <p className="mt-1 text-center text-sm font-bold text-ink-soft">{two && left >= 0 && left + 1 < total ? `Pages ${left + 1} and ${left + 2} of ${total}` : `Page ${lastShown + 1} of ${total}`}</p>
        </div>
        {book && (isLast || previewOver) ? (
          <Link href={exitHref} className="inline-flex min-h-14 min-w-24 tab:min-w-32 items-center justify-center rounded-full bg-gold px-4 tab:px-6 text-lg font-bold text-ink shadow-card">Library →</Link>
        ) : isLast ? (
          <Link href={quizHref} className="inline-flex min-h-14 min-w-24 tab:min-w-32 items-center justify-center rounded-full bg-gold px-4 tab:px-6 text-lg font-bold text-ink shadow-card">Quiz →</Link>
        ) : (
          <button type="button" onClick={() => go(nextIndex)} disabled={!solvedDecision && picked.length === 0} className="min-h-14 min-w-24 tab:min-w-32 rounded-full bg-royal px-4 tab:px-6 text-lg font-bold text-white shadow-card disabled:opacity-40">
            Next →
          </button>
        )}
      </nav>
    </div>
  );
}

/** Where a preview stops. No prices and no upgrade button in a child's area. */
function PreviewEnd({ className, exitHref }: { className: string; exitHref: string }) {
  return (
    <div className={`${className} flex flex-col items-center justify-center text-center`}>
      <p className="font-display text-4xl text-royal">To be continued!</p>
      <p className="text-xl">That was the first part of this book. Ask your grown-up about the rest.</p>
      <Link href={exitHref} className="inline-flex min-h-14 items-center rounded-full bg-gold px-6 font-bold text-ink shadow-card">Find another book</Link>
    </div>
  );
}

/** The last page. It is filled in only when the book was really read and every activity was tried. */
function BookCertificate({ label, className, title, book, picture, tried, pages, go, exitHref }: {
  label: string; className: string; title: string; book: IllustratedBook; picture?: Picture; tried: string[]; pages: StoryPage[]; go: (to: number) => void; exitHref: string;
}) {
  const left = book.quizzes.filter((q) => !tried.includes(q.id));
  const [today] = useState(() => new Date());
  if (left.length > 0) {
    return (
      <section aria-label={label} className={className}>
        <h2 className="font-display text-3xl text-royal">Your certificate is almost ready</h2>
        <p className="text-xl">You read all the way to the end! Try {left.length === 1 ? "one more activity" : `${left.length} more activities`} and your certificate will be here.</p>
        <ul className="space-y-3">
          {left.map((q) => {
            const at = pages.findIndex((p) => p.content.activity === book.quizzes.indexOf(q) + 1);
            return (
              <li key={q.id}>
                <button type="button" onClick={() => go(at)} className="min-h-14 w-full rounded-2xl bg-sun/25 px-5 text-left text-lg font-bold text-ink hover:bg-sun/40">{q.title} (page {at + 1})</button>
              </li>
            );
          })}
        </ul>
      </section>
    );
  }
  return (
    <section aria-label={label} className={className}>
      <div className="@container relative mx-auto max-w-[40rem]">
        {picture && <BookPicture files={book.files} picture={picture} square eager />}
        <div className="absolute inset-x-[13%] top-[11%] text-center text-navy" style={{ fontSize: "2.4cqw" }}>
          <h2 className="font-display leading-tight" style={{ fontSize: "5cqw" }}>Certificate of Achievement</h2>
          <p className="font-bold" style={{ marginTop: "1.5cqw" }}>This certificate is presented to</p>
          <p className="font-display text-royal" style={{ fontSize: "7cqw", lineHeight: 1.2 }}>{book.readerName}</p>
          <p className="font-bold">for reading {title} from the first page to the last, and trying all {book.quizzes.length} activities.</p>
          <p style={{ marginTop: "1cqw" }}>{(book.earnedAt ? new Date(book.earnedAt) : today).toLocaleDateString("en-US", { dateStyle: "long" })}</p>
        </div>
      </div>
      <p className="text-center text-lg">Your grown-up can print this from the parent area.</p>
      <p className="text-center"><Link href={exitHref} className="inline-flex min-h-14 items-center rounded-full bg-gold px-6 font-bold text-ink shadow-card">Back to the library</Link></p>
    </section>
  );
}
