"use client";

import { useRef, useState } from "react";
import { coins, goalProgress, JARS, SIM, step, type Jar, type SimAction, type SimState } from "@/lib/money-sim";

type SaveFn = (state: SimState) => Promise<boolean>;

const JAR_INFO: Record<Jar, { icon: string; title: string; hint: string; color: string }> = {
  spend: { icon: "🛍️", title: "Spend", hint: "For things you buy now.", color: "bg-coral/15 ring-coral/40" },
  save: { icon: "🐷", title: "Save", hint: "For your big goal.", color: "bg-teal/15 ring-teal/40" },
  share: { icon: "💝", title: "Share", hint: "For helping others.", color: "bg-sun/20 ring-sun/50" },
};

/**
 * The Money Lab: earn pretend coins with jobs, sort them into spend, save and
 * share jars, shop for needs and wants, save toward a goal and share with a
 * cause. Big buttons, no dragging, everything readable aloud.
 */
export function MoneyLab({ initial, save }: { initial: SimState; save: SaveFn }) {
  const [state, setState] = useState(initial);
  const [message, setMessage] = useState("Pick a job to earn your first pretend coins!");
  const [ok, setOk] = useState(true);
  const [confirmReset, setConfirmReset] = useState(false);
  const saving = useRef(Promise.resolve(true));

  const act = (action: SimAction) => {
    const r = step(state, action);
    setMessage(r.message);
    setOk(r.ok);
    setConfirmReset(false);
    if (r.ok) {
      setState(r.state);
      // Saves run one after another, so the last one always wins.
      saving.current = saving.current.then(() => save(r.state)).catch(() => false);
    }
  };
  const progress = goalProgress(state);
  const shelf = state.owned.map((id) => SIM.store.find((i) => i.id === id) ?? SIM.goals.find((g) => g.id === id)).filter((x) => x !== undefined);

  return (
    <div className="space-y-6">
      <div className="sticky top-2 z-10 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-midnight p-4 text-white shadow-card">
        <p className="font-display text-2xl">Day {state.day}</p>
        <ul className="flex flex-wrap gap-2 text-lg font-bold" aria-label="My jars">
          <li className="rounded-full bg-white/10 px-4 py-1">🪙 To sort: <span data-testid="jar-unsorted">{state.unsorted}</span></li>
          {JARS.map((j) => (
            <li key={j} className="rounded-full bg-white/10 px-4 py-1">{JAR_INFO[j].icon} {JAR_INFO[j].title}: <span data-testid={`jar-${j}`}>{state[j]}</span></li>
          ))}
        </ul>
      </div>
      <p role="status" aria-live="polite" className={`rounded-2xl p-4 text-lg font-bold ${ok ? "bg-leaf/15 text-green-900" : "bg-sun/20 text-ink"}`}>{message}</p>

      <Section n={1} title="Earn" intro="Do a job to earn pretend coins. Each job can be done once a day.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SIM.jobs.map((j) => {
            const done = state.doneToday.includes(j.id);
            return (
              <button key={j.id} type="button" disabled={done} onClick={() => act({ type: "work", job: j.id })}
                className="flex min-h-20 items-center gap-3 rounded-2xl bg-ivory p-4 text-left font-bold ring-2 ring-transparent hover:ring-royal/30 disabled:opacity-50">
                <span aria-hidden="true" className="text-4xl">{j.icon}</span>
                <span className="flex-1">{j.label}<span className="block text-sm font-normal text-ink-soft">{done ? "Done today ✓" : `Earn ${coins(j.coins)}`}</span></span>
              </button>
            );
          })}
        </div>
        <button type="button" onClick={() => act({ type: "next_day" })} className="mt-3 min-h-12 rounded-full bg-royal px-6 font-bold text-white shadow-card">🌅 Start a new day</button>
      </Section>

      <Section n={2} title="Sort" intro="Smart savers split their coins. Tap a jar to drop one coin in.">
        <div className="grid gap-3 sm:grid-cols-3">
          {JARS.map((j) => (
            <div key={j} className={`space-y-2 rounded-3xl p-4 ring-2 ${JAR_INFO[j].color}`}>
              <p className="text-center text-5xl" aria-hidden="true">{JAR_INFO[j].icon}</p>
              <p className="text-center font-display text-2xl">{JAR_INFO[j].title}: {state[j]}</p>
              <p className="text-center text-sm text-ink-soft">{JAR_INFO[j].hint}</p>
              <div className="flex gap-2">
                <button type="button" disabled={state.unsorted < 1} onClick={() => act({ type: "sort", jar: j, coins: 1 })} aria-label={`Put 1 coin in the ${j} jar`}
                  className="min-h-12 flex-1 rounded-full bg-white font-bold shadow-card disabled:opacity-40">+1</button>
                <button type="button" disabled={state.unsorted < 1} onClick={() => act({ type: "sort", jar: j, coins: state.unsorted })} aria-label={`Put all coins in the ${j} jar`}
                  className="min-h-12 flex-1 rounded-full bg-white font-bold shadow-card disabled:opacity-40">All</button>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section n={3} title="Spend" intro="The shop takes coins from your spend jar. Needs first, then wants!">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SIM.store.map((i) => (
            <li key={i.id}>
              <button type="button" disabled={state.spend < i.price} onClick={() => act({ type: "buy", item: i.id })}
                className="flex min-h-20 w-full items-center gap-3 rounded-2xl bg-ivory p-4 text-left font-bold ring-2 ring-transparent hover:ring-royal/30 disabled:opacity-50">
                <span aria-hidden="true" className="text-4xl">{i.icon}</span>
                <span className="flex-1">Buy {i.label}<span className="block text-sm font-normal text-ink-soft">{coins(i.price)}</span></span>
                <span className={`rounded-full px-3 py-1 text-xs uppercase ${i.kind === "need" ? "bg-leaf/25 text-green-900" : "bg-sky/25 text-navy"}`}>{i.kind}</span>
              </button>
            </li>
          ))}
        </ul>
      </Section>

      <Section n={4} title="Save" intro="Choose something bigger to save for. Only your save jar counts!">
        <div className="flex flex-wrap gap-3" role="group" aria-label="Savings goals">
          {SIM.goals.map((g) => (
            <button key={g.id} type="button" aria-pressed={state.goal === g.id} onClick={() => act({ type: "set_goal", goal: g.id })}
              className={`flex min-h-16 items-center gap-2 rounded-2xl px-4 font-bold ring-4 ${state.goal === g.id ? "bg-teal/20 ring-teal" : "bg-ivory ring-transparent"}`}>
              <span aria-hidden="true" className="text-3xl">{g.icon}</span>{g.label} · {coins(g.price)}
            </button>
          ))}
        </div>
        {progress && (
          <div className="mt-4 space-y-3">
            <p className="flex justify-between font-bold"><span>Saving for {progress.goal.label}</span><span>{Math.min(state.save, progress.goal.price)} of {progress.goal.price}</span></p>
            <div className="h-5 overflow-hidden rounded-full bg-ivory" role="progressbar" aria-label={`Saving for ${progress.goal.label}`} aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-teal" style={{ width: `${progress.percent}%` }} />
            </div>
            <button type="button" disabled={state.save < progress.goal.price} onClick={() => act({ type: "buy_goal" })}
              className="min-h-12 rounded-full bg-gold px-6 font-bold text-ink shadow-card disabled:opacity-40">🎉 Get my goal</button>
          </div>
        )}
      </Section>

      <Section n={5} title="Share" intro="Give everything in your share jar to a good cause.">
        <div className="grid gap-3 sm:grid-cols-3">
          {SIM.causes.map((c) => (
            <button key={c.id} type="button" disabled={state.share < 1} onClick={() => act({ type: "give", cause: c.id })}
              className="flex min-h-20 items-center gap-3 rounded-2xl bg-ivory p-4 text-left font-bold ring-2 ring-transparent hover:ring-royal/30 disabled:opacity-50">
              <span aria-hidden="true" className="text-4xl">{c.icon}</span>Share with {c.label}
            </button>
          ))}
        </div>
      </Section>

      <section className="space-y-3 rounded-3xl bg-white p-5 shadow-card sm:p-6" aria-labelledby="shelf">
        <h2 id="shelf" className="font-display text-2xl">My shelf</h2>
        {shelf.length === 0 ? <p className="text-ink-soft">Things you buy will show up here.</p> : (
          <ul className="flex flex-wrap gap-2">
            {shelf.map((x, i) => <li key={i} className="rounded-full bg-ivory px-3 py-1 font-bold"><span aria-hidden="true">{x.icon}</span> {x.label}</li>)}
          </ul>
        )}
        <p className="text-lg">You have earned <b>{coins(state.earned)}</b> and shared <b>{coins(state.given)}</b> so far.</p>
        <button type="button" onClick={() => (confirmReset ? (act({ type: "reset" }), setConfirmReset(false)) : setConfirmReset(true))}
          className="min-h-11 rounded-full px-4 font-bold text-ink-soft underline">
          {confirmReset ? "Tap again to start over" : "Start over"}
        </button>
      </section>
    </div>
  );
}

function Section({ n, title, intro, children }: { n: number; title: string; intro: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-3xl bg-white p-5 shadow-card sm:p-6" aria-labelledby={`step-${n}`}>
      <h2 id={`step-${n}`} className="font-display text-2xl text-ink">{n}. {title}</h2>
      <p className="text-lg text-ink-soft">{intro}</p>
      {children}
    </section>
  );
}

