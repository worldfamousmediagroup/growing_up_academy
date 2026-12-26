"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useNarration } from "./use-narration";
import { stableShuffle, type Picture, type Quiz } from "@/lib/storybook";
import { BookPicture } from "./picture";

type RecordFn = (activityId: string, solved: boolean) => Promise<unknown> | void;

/**
 * Visual etiquette quizzes. Every answer gets a kind explanation, and a child
 * can always try again. When `record` is given (child mode), each check is saved.
 */
export function QuizList({ quizzes, record, solvedIds = [], files }: { quizzes: Quiz[]; record?: RecordFn; solvedIds?: string[]; files?: string }) {
  const [solved, setSolved] = useState<Set<string>>(new Set(solvedIds));
  const onResult = (id: string, ok: boolean) => {
    void record?.(id, ok);
    if (ok) setSolved((s) => new Set(s).add(id));
  };
  return (
    <div className="space-y-6">
      <p className="text-lg font-bold text-royal" role="status">
        {solved.size} of {quizzes.length} games finished {solved.size === quizzes.length && quizzes.length > 0 ? "🎉 Amazing work!" : ""}
      </p>
      {quizzes.map((q, i) => (
        <QuizCard key={q.id} quiz={q} number={i + 1} solved={solved.has(q.id)} onResult={(ok) => onResult(q.id, ok)} files={files} />
      ))}
    </div>
  );
}

/** One quiz question in its card. Used by the quiz games page, the end-of-lesson quiz and a book's activity pages. `files` is where a book's pictures live. */
export function QuizCard({ quiz: q, number, solved, onResult, files = "" }: { quiz: Quiz; number: number; solved: boolean; onResult: (ok: boolean) => void; files?: string }) {
  const { picture, think } = q.config as { picture?: Picture; think?: string };
  return (
    <section aria-labelledby={`quiz-${q.id}`} className="space-y-4 rounded-3xl bg-white p-5 shadow-card sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`quiz-${q.id}`} className="font-display text-2xl text-ink">
          {number}. {q.title} {solved && <span aria-label="finished">⭐</span>}
        </h2>
        {q.isSample && <span className="rounded-full bg-sun/30 px-3 py-1 text-xs font-bold">Sample activity</span>}
      </div>
      <p className="text-lg">{q.prompt}</p>
      {picture && <BookPicture files={files} picture={picture} />}
      <QuizBody quiz={q} onResult={onResult} files={files} />
      {think && <p className="rounded-2xl bg-royal/10 p-4 text-lg text-navy"><b>Think about it:</b> {think.replace(/^Think about it:\s*/, "")}</p>}
    </section>
  );
}

/** In a book with Read to me on, the reading speed; answers' feedback is then read aloud too. */
export const ReadAloud = createContext<number | null>(null);

/** `text` explains the right answer; `response` is written for the exact choice, right or not. */
function Feedback({ ok, text, response }: { ok: boolean; text: string; response?: string }) {
  const said = response ?? (ok ? `Yes! ${text}` : "Not quite. Have another try! ");
  const rate = useContext(ReadAloud);
  const narration = useNarration(rate ?? 1);
  const { available, speak } = narration;
  useEffect(() => {
    if (rate !== null && available) speak([{ speaker: null, speakerSlug: null, text: said }]);
  }, [rate, available, speak, said]);
  return (
    <p role="status" className={`rounded-2xl p-4 text-lg font-bold ${ok ? "bg-leaf/20 text-green-900" : "bg-sun/20 text-ink"}`}>
      {said}
    </p>
  );
}

function QuizBody({ quiz, onResult, files }: { quiz: Quiz; onResult: (ok: boolean) => void; files: string }) {
  switch (quiz.type) {
    case "spot_the_mistake":
      if ("finds" in quiz.config) return <FindAll id={quiz.id} finds={quiz.config.finds} explanation={quiz.config.explanation} onResult={onResult} />;
      return <PickOne options={quiz.config.options} explanation={quiz.config.explanation} onResult={onResult} files={files} />;
    case "choose_illustration":
      return <PickOne options={quiz.config.options} explanation={quiz.config.explanation} onResult={onResult} files={files} />;
    case "true_false":
      return <TrueFalse statements={quiz.config.statements} onResult={onResult} />;
    case "order_steps":
      return <OrderSteps id={quiz.id} steps={quiz.config.steps} pictures={quiz.config.pictures} files={files} explanation={quiz.config.explanation} onResult={onResult} />;
    case "scenario":
      return <PickAny options={quiz.config.options} explanation={quiz.config.explanation} onResult={onResult} />;
    case "match":
      return <Match id={quiz.id} pairs={quiz.config.pairs} explanation={quiz.config.explanation} onResult={onResult} />;
    case "table_setting":
      return <TableSetting config={quiz.config} onResult={onResult} />;
  }
}

type Choice = { icon?: string; label: string; correct: boolean; picture?: Picture; response?: string };

function PickOne({ options, explanation, onResult, files }: { options: Choice[]; explanation: string; onResult: (ok: boolean) => void; files: string }) {
  const [picked, setPicked] = useState<number | null>(null);
  const pictures = options.some((o) => o.picture);
  return (
    <div className="space-y-3">
      <div className={`grid gap-3 sm:grid-cols-2 ${pictures ? "sm:grid-cols-3" : "lg:grid-cols-4"}`}>
        {options.map((o, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={picked === i}
            onClick={() => { setPicked(i); onResult(o.correct); }}
            className={`flex min-h-32 flex-col items-center gap-2 rounded-3xl p-3 text-center font-bold ring-4 ${o.picture ? "" : "justify-center"} ${picked === i ? (o.correct ? "bg-leaf/20 ring-leaf" : "bg-sun/20 ring-sun") : "bg-ivory ring-transparent hover:ring-royal/30"}`}
          >
            {/* The words on the button already say what the picture shows. */}
            {o.picture ? <BookPicture files={files} picture={{ ...o.picture, alt: "" }} square className="w-full" /> : <span aria-hidden="true" className="text-5xl">{o.icon}</span>}
            <span>{o.picture && <span aria-hidden="true">{String.fromCharCode(65 + i)}. </span>}{o.label}</span>
          </button>
        ))}
      </div>
      {picked !== null && <Feedback ok={options[picked].correct} text={explanation} response={options[picked].response} />}
    </div>
  );
}

/** One busy picture, several things to find. The list is in words, so it works by eye, by ear or with a helper. */
function FindAll({ id, finds, explanation, onResult }: { id: string; finds: { text: string; real: boolean }[]; explanation: string; onResult: (ok: boolean) => void }) {
  const list = useMemo(() => stableShuffle(finds, id), [finds, id]);
  const [picked, setPicked] = useState<string[]>([]);
  const goal = finds.filter((f) => f.real).length;
  const found = list.filter((f) => f.real && picked.includes(f.text)).length;
  const last = list.find((f) => f.text === picked[picked.length - 1]);
  const choose = (f: { text: string; real: boolean }) => {
    const next = [...picked.filter((t) => t !== f.text), f.text];
    setPicked(next);
    onResult(list.every((x) => !x.real || next.includes(x.text)));
  };
  return (
    <div className="space-y-3">
      <p className="text-lg font-bold text-royal">Tap everything you can see in the picture. Found: {found} of {goal}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {list.map((f) => {
          const on = picked.includes(f.text);
          return (
            <button key={f.text} type="button" aria-pressed={on} onClick={() => choose(f)} className={`flex min-h-16 items-center gap-3 rounded-2xl p-4 text-left text-lg font-bold ring-4 ${on ? (f.real ? "bg-leaf/20 ring-leaf" : "bg-sun/20 ring-sun") : "bg-ivory ring-transparent hover:ring-royal/30"}`}>
              <span className="flex-1">{f.text}</span>
              {on && <span className="text-base">{f.real ? "✔ Found it" : "Not in the picture"}</span>}
            </button>
          );
        })}
      </div>
      {last && (
        <p role="status" className={`rounded-2xl p-4 text-lg font-bold ${last.real ? "bg-leaf/20 text-green-900" : "bg-sun/20 text-ink"}`}>
          {found === goal ? explanation : last.real ? `Good eyes! ${goal - found} more to find.` : "Look again. That one isn't happening. Try another!"}
        </p>
      )}
    </div>
  );
}

/** Several answers are good. Any good one counts; the child can try them all. */
function PickAny({ options, explanation, onResult }: { options: { icon?: string; label: string; good: boolean; response?: string }[]; explanation: string; onResult: (ok: boolean) => void }) {
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const last = [...picked].at(-1);
  return (
    <div className="space-y-3">
      <div className={`grid gap-3 sm:grid-cols-2 ${options.some((o) => o.icon) ? "lg:grid-cols-3" : ""}`}>
        {options.map((o, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={picked.has(i)}
            onClick={() => { setPicked((s) => new Set([...[...s].filter((x) => x !== i), i])); onResult(o.good); }}
            className={`flex min-h-28 flex-col items-center justify-center gap-2 rounded-3xl p-4 text-center font-bold ring-4 ${picked.has(i) ? (o.good ? "bg-leaf/20 ring-leaf" : "bg-sun/20 ring-sun") : "bg-ivory ring-transparent hover:ring-royal/30"}`}
          >
            {o.icon && <span aria-hidden="true" className="text-5xl">{o.icon}</span>}
            {o.label}
            {picked.has(i) && <span className="text-sm">{o.good ? "A good choice" : "Not this one"}</span>}
          </button>
        ))}
      </div>
      {last !== undefined && (
        <p role="status" className={`rounded-2xl p-4 text-lg font-bold ${options[last].good ? "bg-leaf/20 text-green-900" : "bg-sun/20 text-ink"}`}>
          {options[last].response ?? (options[last].good ? `Yes! ${explanation} You can try the others too.` : "That one might not help. Try another!")}
        </p>
      )}
    </div>
  );
}

function TrueFalse({ statements, onResult }: { statements: { text: string; answer: boolean; explanation: string }[]; onResult: (ok: boolean) => void }) {
  const [answers, setAnswers] = useState<(boolean | null)[]>(statements.map(() => null));
  const choose = (i: number, value: boolean) => {
    const next = answers.map((a, j) => (j === i ? value : a));
    setAnswers(next);
    if (next.every((a) => a !== null)) onResult(next.every((a, j) => a === statements[j].answer));
  };
  return (
    <ul className="space-y-3">
      {statements.map((s, i) => {
        const a = answers[i];
        return (
          <li key={i} className="space-y-2 rounded-2xl bg-ivory p-4">
            <p className="text-lg">{s.text}</p>
            <div className="flex gap-3">
              {[true, false].map((v) => (
                <button key={String(v)} type="button" aria-pressed={a === v} onClick={() => choose(i, v)} className={`min-h-12 min-w-28 rounded-full px-5 font-bold ring-2 ${a === v ? (v === s.answer ? "bg-leaf/25 ring-leaf" : "bg-sun/25 ring-sun") : "bg-white ring-navy/15"}`}>
                  {v ? "✔ True" : "✖ False"}
                </button>
              ))}
            </div>
            {a !== null && (
              <p role="status" className="font-bold">{a === s.answer ? "Yes! " : "Not quite. "}{s.explanation}</p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function OrderSteps({ id, steps, pictures, files, explanation, onResult }: { id: string; steps: string[]; pictures?: Picture[]; files: string; explanation: string; onResult: (ok: boolean) => void }) {
  const start = useMemo(() => stableShuffle(steps, id), [steps, id]);
  const [order, setOrder] = useState(start);
  const [checked, setChecked] = useState<boolean | null>(null);
  const move = (i: number, by: number) => {
    const j = i + by;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
    setChecked(null);
  };
  return (
    <div className="space-y-3">
      <ol className="space-y-2">
        {order.map((step, i) => (
          <li key={step} className="flex items-center gap-3 rounded-2xl bg-ivory p-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-royal font-bold text-white">{i + 1}</span>
            {pictures && <BookPicture files={files} picture={{ ...pictures[steps.indexOf(step)], alt: "" }} square className="w-20 shrink-0 sm:w-32" />}
            <span className="flex-1 text-lg font-bold">{step}</span>
            <button type="button" aria-label={`Move "${step}" up`} disabled={i === 0} onClick={() => move(i, -1)} className="min-h-11 min-w-11 rounded-full bg-white text-xl shadow-card disabled:opacity-30">↑</button>
            <button type="button" aria-label={`Move "${step}" down`} disabled={i === order.length - 1} onClick={() => move(i, 1)} className="min-h-11 min-w-11 rounded-full bg-white text-xl shadow-card disabled:opacity-30">↓</button>
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => { const ok = order.every((s, i) => s === steps[i]); setChecked(ok); onResult(ok); }} className="min-h-12 rounded-full bg-gold px-6 font-bold text-ink shadow-card">
        Check my order
      </button>
      {checked !== null && <Feedback ok={checked} text={explanation} />}
    </div>
  );
}

function Match({ id, pairs, explanation, onResult }: { id: string; pairs: { left: string; right: string }[]; explanation: string; onResult: (ok: boolean) => void }) {
  // Several rows can share an answer (like "Need" and "Want"), so each answer is offered once.
  const answers = useMemo(() => stableShuffle([...new Set(pairs.map((p) => p.right))], `${id}-answers`), [pairs, id]);
  const [chosen, setChosen] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState<boolean | null>(null);
  return (
    <div className="space-y-3">
      <ul className="space-y-3">
        {pairs.map((p, i) => (
          <li key={p.left} className="flex flex-wrap items-center gap-3 rounded-2xl bg-ivory p-3">
            <span className="flex-1 text-lg font-bold">{p.left}</span>
            <label className="sr-only" htmlFor={`${id}-${i}`}>Answer for: {p.left}</label>
            <select
              id={`${id}-${i}`}
              value={chosen[i] ?? ""}
              onChange={(e) => { setChosen({ ...chosen, [i]: e.target.value }); setChecked(null); }}
              className="min-h-12 rounded-full border-2 border-royal/30 bg-white px-4 text-lg font-bold"
            >
              <option value="">Choose…</option>
              {answers.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </li>
        ))}
      </ul>
      <button
        type="button"
        disabled={Object.keys(chosen).length < pairs.length}
        onClick={() => { const ok = pairs.every((p, i) => chosen[i] === p.right); setChecked(ok); onResult(ok); }}
        className="min-h-12 rounded-full bg-gold px-6 font-bold text-ink shadow-card disabled:opacity-40"
      >
        Check my matches
      </button>
      {checked !== null && <Feedback ok={checked} text={explanation} />}
    </div>
  );
}

type TableConfig = Extract<Quiz, { type: "table_setting" }>["config"];

/** Tap an item, then tap its place. Works with touch, mouse and keyboard; no dragging needed. */
function TableSetting({ config, onResult }: { config: TableConfig; onResult: (ok: boolean) => void }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<boolean | null>(null);
  const itemIn = (slot: string) => config.items.find((i) => placed[i.id] === slot);
  const place = (slot: string) => {
    if (!selected) return;
    const next = Object.fromEntries(Object.entries(placed).filter(([, s]) => s !== slot));
    next[selected] = slot;
    setPlaced(next);
    setSelected(null);
    setChecked(null);
  };
  return (
    <div className="space-y-4">
      <div role="group" aria-label="Items" className="flex flex-wrap gap-3">
        {config.items.filter((i) => !placed[i.id]).map((i) => (
          <button key={i.id} type="button" aria-pressed={selected === i.id} onClick={() => setSelected(selected === i.id ? null : i.id)} className={`flex min-h-16 items-center gap-2 rounded-2xl px-4 font-bold ring-4 ${selected === i.id ? "bg-sun/30 ring-sun" : "bg-ivory ring-transparent"}`}>
            <span aria-hidden="true" className="text-3xl">{i.icon}</span>{i.label}
          </button>
        ))}
        {config.items.every((i) => placed[i.id]) && <p className="font-bold text-royal">Everything is on the table!</p>}
      </div>
      <div className="rounded-3xl bg-[#8B5E3C]/15 p-4">
        <p className="mb-3 text-center text-5xl" aria-hidden="true">🍽️</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {config.slots.map((slot) => {
            const item = itemIn(slot.id);
            return (
              <li key={slot.id}>
                <button type="button" onClick={() => (item && !selected ? (setPlaced(Object.fromEntries(Object.entries(placed).filter(([id]) => id !== item.id))), setChecked(null)) : place(slot.id))} className="flex min-h-16 w-full items-center gap-3 rounded-2xl border-2 border-dashed border-navy/30 bg-white px-4 text-left">
                  <span className="text-3xl" aria-hidden="true">{item?.icon ?? "＋"}</span>
                  <span>
                    <span className="block text-sm text-ink-soft">{slot.label}</span>
                    <span className="font-bold">{item ? item.label : selected ? "Put it here" : "Empty"}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <button
        type="button"
        disabled={!config.items.every((i) => placed[i.id])}
        onClick={() => { const ok = config.items.every((i) => placed[i.id] === i.slot); setChecked(ok); onResult(ok); }}
        className="min-h-12 rounded-full bg-gold px-6 font-bold text-ink shadow-card disabled:opacity-40"
      >
        Check my table
      </button>
      {checked !== null && <Feedback ok={checked} text={config.explanation} />}
    </div>
  );
}
