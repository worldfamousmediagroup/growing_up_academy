"use client";

import { useId, useState } from "react";

export type DemoChoice = { id: string; label: string; correct: boolean; feedback: string; scene: "keep" | "laugh" | "share" | "listen" | "interrupt" | "phone" | "napkin" };
export type DemoQuestion = { id: string; prompt: string; question: string; choices: DemoChoice[] };

/** Simple placeholder scenes, clearly not final character art. */
function Scene({ kind }: { kind: DemoChoice["scene"] }) {
  const common = { width: 96, height: 72, viewBox: "0 0 96 72", "aria-hidden": true } as const;
  const head = (x: number, fill: string) => <circle cx={x} cy={24} r={10} fill={fill} />;
  const body = (x: number, fill: string) => <rect x={x - 10} y={36} width={20} height={24} rx={8} fill={fill} />;
  return (
    <svg {...common}>
      <rect width="96" height="72" rx="12" fill="#f3efe4" />
      {head(30, "#8d5a3b")}
      {body(30, "#2e9c93")}
      {head(66, "#c99372")}
      {body(66, "#6b46a3")}
      {kind === "share" && <><rect x="42" y="44" width="12" height="10" rx="2" fill="#f2b33d" /><path d="M40 40 Q48 32 56 40" stroke="#4b2a7b" strokeWidth="2" fill="none" /></>}
      {kind === "keep" && <><rect x="14" y="50" width="10" height="8" rx="2" fill="#f2b33d" /><rect x="20" y="44" width="10" height="8" rx="2" fill="#e8735a" /><rect x="10" y="40" width="10" height="8" rx="2" fill="#4fa3e0" /></>}
      {kind === "laugh" && <path d="M24 28 Q30 34 36 28" stroke="#141a33" strokeWidth="2" fill="none" />}
      {kind === "listen" && <path d="M44 22 h8 M44 26 h6" stroke="#4b2a7b" strokeWidth="2" />}
      {kind === "interrupt" && <path d="M40 16 l8 4 l-8 4" stroke="#e8735a" strokeWidth="2" fill="none" />}
      {kind === "phone" && <rect x="24" y="40" width="10" height="16" rx="2" fill="#141a33" />}
      {kind === "napkin" && <path d="M22 48 h16 l-8 8z" fill="#ffffff" stroke="#a9b0ba" />}
    </svg>
  );
}

export function TrueCharmDemo({ questions }: { questions: DemoQuestion[] }) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const groupId = useId();
  const q = questions[index];
  const choice = q.choices.find((c) => c.id === picked);

  return (
    <div className="rounded-[--radius-card] bg-white p-6 shadow-lift ring-1 ring-navy/5 sm:p-8">
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-royal">Which One Shows True Charm?</p>
      <p className="mt-3 text-lg text-ink-soft">{q.prompt}</p>
      <h3 id={groupId} className="mt-1 text-2xl text-ink">
        {q.question}
      </h3>
      <div role="radiogroup" aria-labelledby={groupId} className="mt-6 grid gap-3 sm:grid-cols-3">
        {q.choices.map((c, i) => {
          const isPicked = picked === c.id;
          return (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={isPicked}
              onClick={() => setPicked(c.id)}
              className={`flex min-h-32 flex-col items-center gap-3 rounded-2xl p-4 text-center ring-2 transition ${
                isPicked ? (c.correct ? "bg-leaf/10 ring-leaf" : "bg-sun/10 ring-sun") : "bg-ivory ring-transparent hover:ring-royal/30"
              }`}
            >
              <Scene kind={c.scene} />
              <span className="font-bold text-ink">
                {String.fromCharCode(65 + i)}. {c.label}
              </span>
            </button>
          );
        })}
      </div>
      <div aria-live="polite" className="mt-5 min-h-16">
        {choice && (
          <div className={`rounded-xl p-4 ${choice.correct ? "bg-leaf/10" : "bg-sun/10"}`}>
            <p className="font-bold text-ink">{choice.correct ? "That shows true charm." : "Let's think about that one together."}</p>
            <p className="mt-1 text-ink-soft">{choice.feedback}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {!choice.correct && (
                <button type="button" onClick={() => setPicked(null)} className="rounded-full bg-white px-4 py-2 font-bold text-royal ring-1 ring-royal/30">
                  Try again
                </button>
              )}
              {choice.correct && questions.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setIndex((index + 1) % questions.length);
                    setPicked(null);
                  }}
                  className="rounded-full bg-royal px-4 py-2 font-bold text-white"
                >
                  Next question
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      <p className="mt-2 text-xs text-ink-soft">Sample activity with placeholder pictures. Final illustrations will show the Charm Crew.</p>
    </div>
  );
}

export const DEMO_QUESTIONS: DemoQuestion[] = [
  {
    id: "toys",
    prompt: "Cameron has several toys, but Elijah does not have one.",
    question: "What should Cameron do?",
    choices: [
      { id: "a", label: "Keep all the toys", correct: false, scene: "keep", feedback: "Keeping everything means Elijah is left out. Sharing lets both friends play, and Cameron still gets a turn." },
      { id: "b", label: "Laugh at Elijah", correct: false, scene: "laugh", feedback: "Laughing at someone can hurt their feelings. A kind friend notices when someone is left out and helps." },
      { id: "c", label: "Offer to share and take turns", correct: true, scene: "share", feedback: "Sharing and taking turns means everyone gets to play. That is generosity, and it makes friendships stronger." },
    ],
  },
  {
    id: "listening",
    prompt: "Sofia is excited, and Maya is telling a story.",
    question: "Which choice shows respectful listening?",
    choices: [
      { id: "a", label: "Talk over Maya", correct: false, scene: "interrupt", feedback: "Interrupting can make someone feel their words do not matter. Sofia can wait and share her idea next." },
      { id: "b", label: "Look at Maya and wait", correct: true, scene: "listen", feedback: "Looking at the speaker and waiting for your turn shows you care about what they are saying." },
      { id: "c", label: "Check a phone", correct: false, scene: "phone", feedback: "A phone pulls attention away from the person speaking. Putting it away shows respect." },
    ],
  },
  {
    id: "table",
    prompt: "Jordan sits down for dinner with the family.",
    question: "What is the best first step at the table?",
    choices: [
      { id: "a", label: "Napkin on the lap", correct: true, scene: "napkin", feedback: "Placing your napkin on your lap is a polite way to start a meal and keeps clothes clean." },
      { id: "b", label: "Use a phone at the table", correct: false, scene: "phone", feedback: "Meals are a time to talk together. Devices can wait until after dinner." },
      { id: "c", label: "Grab food before others sit", correct: false, scene: "keep", feedback: "Waiting until everyone is seated shows consideration for the people sharing the meal." },
    ],
  },
];
