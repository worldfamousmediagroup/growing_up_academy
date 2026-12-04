import Link from "next/link";
import {
  adventureList,
  challenges,
  milestoneGrowth,
  todaysAdventure,
  type AdventureData,
  type AdventureItem,
} from "@/lib/journey/adventure";

const KIND_ICON: Record<AdventureItem["kind"], string> = { welcome: "👋", lesson: "📖", storybook: "📚", game: "🎲", achievement: "🎯" };
const CHALLENGE_STATE: Record<AdventureItem["state"], string> = {
  planned: "Ready to try",
  started: "Working on it",
  waiting: "Ask my grown-up to check",
  done: "Done!",
};
const PLANT = ["🌱", "🌿", "🪴", "🌷", "🌻"];

const tile = "rounded-[2rem] border-4 border-white bg-white p-5 shadow-card";
const bigLink = "kid-font flex min-h-16 items-center gap-3 rounded-2xl px-4 py-3 text-xl font-semibold text-navy transition hover:-translate-y-0.5";

/**
 * "My Adventure": the child's own plan at the top of the campus. It never
 * shows parent answers, reasons or scores, and there are no streaks to lose.
 */
export function AdventurePanel({
  data,
  items,
  goals,
  show,
}: {
  data: AdventureData;
  items: AdventureItem[];
  goals: { id: string; title: string }[];
  show: (section: string) => boolean;
}) {
  const today = todaysAdventure(items);
  const mine = challenges(items);
  const list = adventureList(items);
  const growth = milestoneGrowth(data, items);
  return (
    <section aria-labelledby="adventure-heading" className="space-y-4">
      <h2 id="adventure-heading" className="font-display text-3xl text-navy">My Adventure</h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className={`${tile} bg-sun/25 lg:col-span-2`}>
          <h3 className="text-xl text-navy">Today&apos;s adventure</h3>
          {today ? (
            <Link href={today.href} className={`${bigLink} mt-2 bg-white`}>
              <span aria-hidden="true" className="text-4xl">{KIND_ICON[today.kind]}</span>
              <span>{today.title}</span>
              <span aria-hidden="true" className="ml-auto text-2xl">▶</span>
            </Link>
          ) : (
            <p className="mt-2 text-lg">You finished everything on your adventure so far. Amazing! Explore any place on campus.</p>
          )}
          {data.resume && data.resume.href !== today?.href && (
            <p className="mt-3">
              <Link href={data.resume.href} className="font-bold text-royal underline">Keep going: {data.resume.title}</Link>
            </p>
          )}
        </div>

        <div className={`${tile} bg-leaf/15`}>
          <h3 className="text-xl text-navy">My next milestone</h3>
          <p className="mt-2 flex items-center gap-3">
            <span aria-hidden="true" className="text-5xl">{PLANT[growth.stage]}</span>
            <span className="text-lg">{growth.milestone?.title ?? "Keep exploring!"}</span>
          </p>
          {growth.total > 0 && (
            <p className="mt-2 text-sm font-bold text-ink-soft">
              {growth.done} of {growth.total} adventure steps done. Your plant grows with every one.
            </p>
          )}
        </div>

        {show("goals") && goals.length > 0 && (
          <div className={tile}>
            <h3 className="text-xl text-navy">My goals</h3>
            <ul className="mt-2 space-y-2">
              {goals.slice(0, 5).map((g) => (
                <li key={g.id} className="flex items-center gap-3 text-lg"><span aria-hidden="true" className="text-2xl">⭐</span>{g.title}</li>
              ))}
            </ul>
          </div>
        )}

        {list.length > 0 && (
          <div className={tile}>
            <h3 className="text-xl text-navy">My lessons and books</h3>
            <ul className="mt-2 space-y-1">
              {list.map((i) => (
                <li key={i.id}>
                  <Link href={i.href} className="flex min-h-11 items-center gap-2 rounded-xl px-2 text-lg hover:bg-sky/15">
                    <span aria-hidden="true">{KIND_ICON[i.kind]}</span>
                    <span className="flex-1">{i.title}</span>
                    {i.state === "done" && <span className="text-sm font-bold text-green-800">⭐ Done</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {show("challenges") && mine.length > 0 && (
          <div className={tile}>
            <h3 className="text-xl text-navy">My challenges</h3>
            <ul className="mt-2 space-y-1">
              {mine.map((c) => (
                <li key={c.id}>
                  <Link href={c.href} className="flex min-h-11 flex-col rounded-xl px-2 py-1 hover:bg-coral/10">
                    <span className="text-lg">🎯 {c.title}</span>
                    <span className={`text-sm font-bold ${c.state === "done" ? "text-green-800" : "text-ink-soft"}`}>{CHALLENGE_STATE[c.state]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {show("calm") && (
          <Link href="/student/calm?from=%2Fstudent" className={`${tile} ${bigLink} bg-leaf/25 text-2xl`}>
            <span aria-hidden="true" className="text-5xl">🌿</span>
            <span>
              Calm Corner
              <span className="block text-base font-normal text-ink-soft">Breathe, rest or take a break any time.</span>
            </span>
          </Link>
        )}
      </div>
    </section>
  );
}
