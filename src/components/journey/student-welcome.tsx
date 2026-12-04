"use client";

import { useState } from "react";
import { CrewLineup, SpeechBubble } from "@/components/crew";
import { finishWelcome } from "@/app/student/actions";

type Pick = { id: string; title: string; href: string; kind: string };

function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

const STEPS = ["hello", "crew", "favorites", "challenges", "start"] as const;
const big = "kid-font inline-flex min-h-14 items-center justify-center gap-2 rounded-full px-6 text-xl font-semibold shadow-card transition hover:-translate-y-0.5";

/**
 * The child's first-visit welcome after the grown-up approves the plan. Every
 * step can be skipped. Favorite interests only add themes; they never change
 * the grown-up's goals.
 */
export function StudentWelcome({ nickname, interests, favorites, picks }: { nickname: string; interests: { value: string; label: string }[]; favorites: string[]; picks: Pick[] }) {
  const [step, setStep] = useState(0);
  const [chosen, setChosen] = useState<string[]>(favorites);
  const id = STEPS[step];
  const say: Record<(typeof STEPS)[number], string> = {
    hello: `Welcome to Growing Up Academy, ${nickname}! This is your very own adventure. You'll learn new things, discover your strengths, complete exciting challenges, and celebrate everything you accomplish along the way.`,
    crew: "Meet the Charm Crew! We'll be learning and exploring with you.",
    favorites: "What do you love? Pick as many as you like, or skip.",
    challenges: "Here's how challenges work. Try it in real life, tell your grown-up, and earn a badge!",
    start: "What would you like to do first?",
  };
  const toggle = (v: string) => setChosen((c) => (c.includes(v) ? c.filter((x) => x !== v) : c.length < 10 ? [...c, v] : c));

  return (
    <form action={finishWelcome} className="space-y-6">
      {chosen.map((v) => <input key={v} type="hidden" name="favorite" value={v} />)}
      <p className="text-center font-bold text-ink-soft" aria-live="polite">Step {step + 1} of {STEPS.length}</p>
      <div className="mx-auto h-3 max-w-md overflow-hidden rounded-full bg-white" aria-hidden="true">
        <div className="h-full rounded-full bg-sun transition-all" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
      </div>

      <section aria-labelledby="welcome-step" className="space-y-5 rounded-[2.5rem] border-4 border-white bg-white/95 p-6 shadow-card">
        <h1 id="welcome-step" className="font-display text-4xl text-navy">
          {id === "hello" && `Hello, ${nickname}!`}
          {id === "crew" && "Meet the Charm Crew"}
          {id === "favorites" && "Pick your favorite things"}
          {id === "challenges" && "How challenges work"}
          {id === "start" && "Start your adventure"}
        </h1>
        <SpeechBubble slug="ms-grace" size={120}>{say[id]}</SpeechBubble>
        <button type="button" onClick={() => speak(say[id])} className="rounded-full bg-sky/20 px-4 py-2 font-bold text-navy">🔊 Read it to me</button>

        {id === "crew" && <CrewLineup size={110} withGrace={false} className="justify-center" />}

        {id === "favorites" && (
          <ul className="flex flex-wrap gap-3" aria-label="Favorite things">
            {interests.map((i) => {
              const on = chosen.includes(i.value);
              return (
                <li key={i.value}>
                  <button type="button" aria-pressed={on} onClick={() => toggle(i.value)}
                    className={`kid-font min-h-12 rounded-full border-4 px-5 text-lg font-semibold ${on ? "border-royal bg-sky/30 text-navy" : "border-white bg-ivory text-navy"}`}>
                    {on ? "✓ " : ""}{i.label}
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {id === "challenges" && (
          <ol className="grid gap-4 sm:grid-cols-3">
            {[["🏠", "Try it in real life", "Like setting the table or sharing a toy."], ["🗣️", "Tell your grown-up", "Tap “I did it!” and they will check."], ["🏅", "Earn a badge", "Every challenge you finish fills your trophy room."]].map(([icon, title, text]) => (
              <li key={title} className="rounded-3xl bg-ivory p-4 text-center">
                <span aria-hidden="true" className="text-5xl">{icon}</span>
                <p className="kid-font mt-2 text-xl font-semibold">{title}</p>
                <p className="text-ink-soft">{text}</p>
              </li>
            ))}
          </ol>
        )}

        {id === "start" && (
          <ul className="grid gap-3 sm:grid-cols-3">
            {picks.map((p) => (
              <li key={p.id}>
                <button name="next" value={p.href} className="kid-font flex min-h-28 w-full flex-col items-center justify-center gap-2 rounded-[2rem] border-4 border-sun bg-sun/20 p-4 text-xl font-semibold text-navy shadow-card">
                  <span aria-hidden="true" className="text-4xl">{p.kind === "storybook" ? "📚" : "📖"}</span>{p.title}
                </button>
              </li>
            ))}
            <li>
              <button name="next" value="/student" className="kid-font flex min-h-28 w-full flex-col items-center justify-center gap-2 rounded-[2rem] border-4 border-white bg-sky/20 p-4 text-xl font-semibold text-navy shadow-card">
                <span aria-hidden="true" className="text-4xl">🗺️</span>Explore the campus
              </button>
            </li>
          </ul>
        )}
      </section>

      <div className="flex flex-wrap justify-between gap-3">
        {step > 0 ? <button type="button" onClick={() => setStep(step - 1)} className={`${big} bg-white text-navy`}>Back</button> : <span />}
        {id !== "start" && (
          <div className="flex gap-3">
            <button type="button" onClick={() => setStep(STEPS.length - 1)} className={`${big} bg-white text-ink-soft`}>Skip</button>
            <button type="button" onClick={() => setStep(step + 1)} className={`${big} bg-royal text-white`}>Next</button>
          </div>
        )}
      </div>
    </form>
  );
}
