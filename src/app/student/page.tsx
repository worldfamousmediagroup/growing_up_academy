import Link from "next/link";
import { requireChild } from "@/lib/auth";
import { getCampus, type PlaceState } from "@/lib/student";

export const metadata = { title: "Campus" };

const ICONS: Record<string, string> = { hall: "🏛️", school: "🎓", dining: "🍽️", library: "📚", trophy: "🏅", star: "⭐", coin: "🪙", spark: "✨", heart: "💛", leaf: "🌿", shield: "🛡️", rocket: "🚀", flag: "🚩", cap: "🎓", building: "🏫" };

const STATE_TEXT: Record<PlaceState, string> = { open: "Open", coming_later: "Coming later", locked: "Ask your grown-up" };

/** The interactive campus. Placeholder map art until the approved campus illustration is ready. */
export default async function CampusPage() {
  const { adult } = await requireChild();
  const places = await getCampus(adult.householdId);
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl text-royal sm:text-4xl">Welcome to campus</h1>
      <div className="relative hidden aspect-[16/10] overflow-hidden rounded-[2rem] bg-gradient-to-b from-sky/30 via-leaf/20 to-leaf/40 shadow-card md:block" aria-hidden="true">
        <svg viewBox="0 0 100 62.5" className="absolute inset-0 size-full" preserveAspectRatio="none">
          <path d="M50 58 C 40 50, 30 48, 32 38 S 60 30, 62 24 S 50 10, 50 6" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.8" />
          <path d="M10 25 Q 50 35 90 25" stroke="#fff" strokeWidth="1.6" fill="none" opacity="0.6" />
        </svg>
        <p className="absolute left-4 top-3 rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-ink-soft">Sample campus map</p>
        {places.map((p) => (
          <Link
            key={p.slug}
            href={`/student/place/${p.slug}`}
            tabIndex={-1}
            className={`campus-pin absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 rounded-2xl px-2 py-1 text-center transition hover:scale-105 ${p.state === "open" ? "" : "opacity-60 grayscale"}`}
            style={{ left: `${p.map_x}%`, top: `${p.map_y}%` }}
          >
            <span className="grid size-14 place-items-center rounded-2xl bg-white text-3xl shadow-card lg:size-16">{ICONS[p.icon] ?? "🏫"}</span>
            <span className="max-w-28 rounded-full bg-white/90 px-2 py-0.5 text-xs font-bold leading-tight text-ink">{p.name}</span>
          </Link>
        ))}
      </div>
      <section aria-labelledby="places-heading">
        <h2 id="places-heading" className="font-display text-2xl text-ink md:sr-only">Places on campus</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {places.map((p) => (
            <li key={p.slug}>
              <Link
                href={`/student/place/${p.slug}`}
                className="flex min-h-20 items-center gap-4 rounded-2xl bg-white p-4 shadow-card ring-2 ring-transparent hover:ring-royal/40"
              >
                <span aria-hidden="true" className="text-4xl">{ICONS[p.icon] ?? "🏫"}</span>
                <span>
                  <span className="block font-display text-lg font-bold">{p.name}</span>
                  <span className={`text-sm font-bold ${p.state === "open" ? "text-green-800" : "text-ink-soft"}`}>{STATE_TEXT[p.state]}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
