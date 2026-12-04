"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const FEELINGS = [
  { emoji: "😊", name: "Happy", note: "It's nice to feel happy. You can enjoy it." },
  { emoji: "😌", name: "Calm", note: "Calm feels good. Take your time." },
  { emoji: "😢", name: "Sad", note: "It's okay to feel sad. You can tell a grown-up you trust." },
  { emoji: "😠", name: "Angry", note: "Angry is a real feeling. You can take a break until it feels smaller." },
  { emoji: "😟", name: "Worried", note: "Worries can feel big. Talking to a trusted grown-up can help." },
  { emoji: "😵‍💫", name: "Too much", note: "When things feel like too much, a quiet break is a great idea." },
  { emoji: "😴", name: "Tired", note: "Your body might need rest. That's okay." },
  { emoji: "🤔", name: "Not sure", note: "You don't have to know. Feelings can be hard to name." },
];

const STRATEGIES = [
  { emoji: "🌬️", text: "Take slow breaths" },
  { emoji: "🎧", text: "Find a quiet spot" },
  { emoji: "🧸", text: "Hold something soft" },
  { emoji: "💧", text: "Have a drink of water" },
  { emoji: "🙋", text: "Ask a grown-up for help" },
  { emoji: "🚶", text: "Move or stretch" },
];

/** Breathing helper. With moving pictures it grows and shrinks; when still, words guide each breath. */
function Breathing() {
  const [phase, setPhase] = useState<"in" | "out">("in");
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!on) return;
    const id = window.setInterval(() => setPhase((p) => (p === "in" ? "out" : "in")), 4000);
    return () => window.clearInterval(id);
  }, [on]);
  return (
    <section aria-labelledby="breathe" className="rounded-[2rem] bg-white p-6 text-center shadow-card">
      <h2 id="breathe" className="text-2xl text-navy">Breathe with me</h2>
      <div className="my-6 grid place-items-center" aria-hidden="true">
        <div className={`calm-breath grid size-40 place-items-center rounded-full bg-sky/25 ring-8 ring-sky/15 ${on ? (phase === "in" ? "calm-in" : "calm-out") : ""}`}>
          <span className="text-5xl">🌬️</span>
        </div>
      </div>
      <p aria-live="polite" className="kid-font text-2xl font-semibold text-navy">{on ? (phase === "in" ? "Breathe in slowly…" : "And breathe out…") : "Press start when you're ready."}</p>
      <button type="button" onClick={() => setOn((o) => !o)} className="kid-btn kid-btn-sky mt-4 min-h-14 rounded-full px-6 py-3 text-lg">
        {on ? "Stop" : "Start breathing"}
      </button>
    </section>
  );
}

/** An optional break timer. It is never required, can be stopped any time, and shows no countdown pressure. */
function BreakTimer({ backHref }: { backHref: string }) {
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!endsAt) return;
    const id = window.setTimeout(() => { setDone(true); setEndsAt(null); }, endsAt - Date.now());
    return () => window.clearTimeout(id);
  }, [endsAt]);
  return (
    <section aria-labelledby="timer" className="rounded-[2rem] bg-white p-6 shadow-card">
      <h2 id="timer" className="text-2xl text-navy">Break timer (if you want one)</h2>
      {done ? (
        <p role="status" className="mt-3 text-lg">Your break time is up. You can stay longer, or <Link href={backHref} className="font-bold text-royal underline">go back</Link> when you&apos;re ready.</p>
      ) : endsAt ? (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p role="status" className="text-lg">Your break timer is on. Relax.</p>
          <button type="button" onClick={() => setEndsAt(null)} className="rounded-full bg-navy/10 px-5 py-3 font-bold text-navy">Stop the timer</button>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-3">
          {[1, 3, 5].map((m) => (
            <button key={m} type="button" onClick={() => { setDone(false); setEndsAt(Date.now() + m * 60_000); }} className="min-h-14 rounded-full bg-sky/15 px-5 py-3 text-lg font-bold text-navy hover:bg-sky/30">
              {m} minute{m > 1 ? "s" : ""}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

export function CalmCorner({ backHref }: { backHref: string }) {
  const [feeling, setFeeling] = useState<number | null>(null);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Breathing />
      <section aria-labelledby="feelings" className="rounded-[2rem] bg-white p-6 shadow-card">
        <h2 id="feelings" className="text-2xl text-navy">How do you feel?</h2>
        <p className="text-ink-soft">Tap a card if you want to. Every feeling is okay. Nothing is saved.</p>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {FEELINGS.map((f, i) => (
            <li key={f.name}>
              <button type="button" aria-pressed={feeling === i} onClick={() => setFeeling(i)} className={`flex min-h-24 w-full flex-col items-center justify-center gap-1 rounded-2xl p-2 text-lg font-bold text-navy ${feeling === i ? "bg-sun/40 ring-4 ring-sun" : "bg-ivory hover:bg-sky/15"}`}>
                <span aria-hidden="true" className="text-4xl">{f.emoji}</span>{f.name}
              </button>
            </li>
          ))}
        </ul>
        {feeling !== null && <p role="status" className="mt-4 rounded-2xl bg-sky/10 p-4 text-lg">{FEELINGS[feeling].note}</p>}
      </section>
      <section aria-labelledby="ideas" className="rounded-[2rem] bg-white p-6 shadow-card">
        <h2 id="ideas" className="text-2xl text-navy">Things that might help</h2>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {STRATEGIES.map((s) => (
            <li key={s.text} className="flex min-h-20 flex-col items-center justify-center rounded-2xl bg-leaf/15 p-3 text-center font-bold text-navy">
              <span aria-hidden="true" className="text-3xl">{s.emoji}</span>{s.text}
            </li>
          ))}
        </ul>
      </section>
      <BreakTimer backHref={backHref} />
      <p className="text-sm text-ink-soft lg:col-span-2">If you ever feel unsafe or very upset, tell a grown-up you trust right away.</p>
    </div>
  );
}
