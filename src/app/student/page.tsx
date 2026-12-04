import Link from "next/link";
import { CrewCharacter, SpeechBubble } from "@/components/crew";
import { requireChild } from "@/lib/auth";
import { getCampus, type PlaceState } from "@/lib/student";

export const metadata = { title: "Campus" };

const ICONS: Record<string, string> = { hall: "🏛️", school: "🎓", dining: "🍽️", library: "📚", trophy: "🏅", star: "⭐", coin: "🪙", spark: "✨", heart: "💛", leaf: "🌿", garden: "🌻", shield: "🛡️", rocket: "🚀", flag: "🚩", cap: "🎓", building: "🏫" };
// Roof colors for places that are not programs.
const FEATURE_COLOR: Record<string, string> = { welcome: "#5B2A86", library: "#3FA9F5", achievements: "#FF7A59", trophies: "#FFC83D", graduation: "#1F2A4D" };

const STATE_TEXT: Record<PlaceState, string> = { open: "Open!", coming_later: "Being built", locked: "Ask your grown-up" };

/** A cartoon building: colored roof, windows, a door and a sign with its icon. */
function Building({ color, icon, state }: { color: string; icon: string; state: PlaceState }) {
  const open = state === "open";
  return (
    <svg viewBox="0 0 80 74" className="h-auto w-[4.5rem] drop-shadow-[0_6px_0_rgba(20,49,90,0.15)] lg:w-24" aria-hidden="true">
      <rect x="10" y="30" width="60" height="40" rx="6" fill={open ? "#FFF8EC" : "#E5E7EB"} stroke="#2A2035" strokeOpacity="0.12" strokeWidth="2" />
      <path d="M4 34 L40 6 L76 34 Z" fill={open ? color : "#9CA3AF"} stroke="#2A2035" strokeOpacity="0.15" strokeWidth="2" strokeLinejoin="round" />
      <rect x="33" y="48" width="14" height="22" rx="7" fill={open ? color : "#9CA3AF"} opacity="0.85" />
      <rect x="17" y="40" width="10" height="10" rx="3" fill={open ? "#9FDBFF" : "#CBD5E1"} />
      <rect x="53" y="40" width="10" height="10" rx="3" fill={open ? "#9FDBFF" : "#CBD5E1"} />
      <circle cx="40" cy="24" r="11" fill="#fff" />
      <text x="40" y="29" textAnchor="middle" fontSize="13">{icon}</text>
      {state === "coming_later" && <path d="M8 70 L18 52 L28 70 Z" fill="#FF9F1C" stroke="#fff" strokeWidth="2" />}
      {state === "locked" && (
        <g transform="translate(58 54)">
          <rect x="-8" y="-2" width="16" height="13" rx="3" fill="#6B7280" />
          <path d="M-5 -2 v-4 a5 5 0 0 1 10 0 v4" stroke="#6B7280" strokeWidth="2.5" fill="none" />
        </g>
      )}
    </svg>
  );
}

/** The scenery behind the campus: hills, trees, a sun and winding paths. */
function Scenery() {
  return (
    <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#7FCBFF" /><stop offset="1" stopColor="#D6F1FF" /></linearGradient>
      </defs>
      <rect width="1600" height="1000" fill="url(#sky)" />
      <circle cx="1440" cy="120" r="70" fill="#FFD54A" />
      <circle cx="1440" cy="120" r="95" fill="#FFD54A" opacity="0.25" />
      {[[220, 110, 1], [700, 70, 0.8], [1100, 150, 1.1]].map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`} fill="#fff">
          <ellipse cx="0" cy="0" rx="70" ry="28" /><ellipse cx="45" cy="-18" rx="45" ry="30" /><ellipse cx="-40" cy="-10" rx="38" ry="24" />
        </g>
      ))}
      <path d="M0 360 Q 300 250 650 330 T 1600 300 V1000 H0 Z" fill="#A8DF7A" />
      <path d="M0 520 Q 400 430 800 500 T 1600 470 V1000 H0 Z" fill="#8BCF5E" />
      <path d="M0 760 Q 500 690 900 760 T 1600 740 V1000 H0 Z" fill="#74BF4A" />
      <path d="M800 990 C 640 860, 520 820, 560 700 S 920 560, 980 470 S 820 280, 800 150" stroke="#FFF3D6" strokeWidth="46" fill="none" strokeLinecap="round" />
      <path d="M120 470 Q 800 600 1480 470" stroke="#FFF3D6" strokeWidth="34" fill="none" strokeLinecap="round" />
      {[[90, 640], [300, 900], [1250, 880], [1520, 650], [1380, 400], [140, 330], [1020, 940], [470, 420]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <rect x="-7" y="0" width="14" height="40" rx="5" fill="#8B5E3C" />
          <circle cx="0" cy="-10" r="38" fill={i % 2 ? "#4FAE3B" : "#5CC04A"} />
          <circle cx="-14" cy="-20" r="10" fill="#fff" opacity="0.18" />
        </g>
      ))}
      {[[600, 860], [660, 880], [1150, 620], [380, 700], [1300, 560]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r="9" fill={["#FF7A59", "#FFC83D", "#FF8FC8", "#ffffff", "#B98CFF"][i]} /><circle r="4" fill="#FFD54A" />
        </g>
      ))}
    </svg>
  );
}

/** The interactive campus. Draft illustration until the approved campus art is ready. */
export default async function CampusPage() {
  const { child } = await requireChild();
  const places = await getCampus(child.premium);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SpeechBubble slug="ms-grace" size={140}>
          Welcome back, {child.nickname}! Where shall we explore today? Tap a building to go inside.
        </SpeechBubble>
        <h1 className="sr-only">Campus</h1>
      </div>

      <div className="relative hidden aspect-[16/10] overflow-hidden rounded-[2.5rem] border-[6px] border-white shadow-card md:block">
        <Scenery />
        <p className="absolute left-4 top-3 rounded-full bg-white/85 px-3 py-1 text-xs font-bold text-ink-soft">Draft campus art</p>
        <div className="absolute bottom-[3%] left-[3%] hidden lg:block" aria-hidden="true"><CrewCharacter slug="cameron" size={120} mood="cheer" /></div>
        <div className="absolute bottom-[3%] right-[2%] hidden lg:block" aria-hidden="true"><CrewCharacter slug="maya" size={116} wave /></div>
        {places.map((p) => {
          const color = p.program?.accent_color ?? FEATURE_COLOR[p.feature ?? ""] ?? "#5B2A86";
          return (
            <Link
              key={p.slug}
              href={`/student/place/${p.slug}`}
              tabIndex={-1}
              aria-hidden="true"
              className="campus-pin hover-wiggle absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
              style={{ left: `${p.map_x}%`, top: `${p.map_y}%` }}
            >
              <Building color={color} icon={ICONS[p.icon] ?? "🏫"} state={p.state} />
              <span className={`kid-font -mt-1 max-w-32 rounded-full px-2.5 py-0.5 text-center text-sm font-semibold leading-tight shadow ${p.state === "open" ? "bg-white text-ink" : "bg-white/70 text-ink-soft"}`}>{p.name}</span>
            </Link>
          );
        })}
      </div>

      <section aria-labelledby="places-heading">
        <h2 id="places-heading" className="text-2xl text-navy md:text-3xl">Places on campus</h2>
        <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {places.map((p) => {
            const color = p.program?.accent_color ?? FEATURE_COLOR[p.feature ?? ""] ?? "#5B2A86";
            return (
              <li key={p.slug}>
                <Link
                  href={`/student/place/${p.slug}`}
                  className="group flex min-h-24 items-center gap-4 rounded-[1.75rem] border-4 border-white bg-white p-4 shadow-card transition hover:-translate-y-1"
                  style={{ borderColor: p.state === "open" ? `${color}55` : undefined }}
                >
                  <span aria-hidden="true" className="grid size-16 shrink-0 place-items-center rounded-2xl text-4xl" style={{ background: p.state === "open" ? `${color}22` : "#F1F5F9" }}>{ICONS[p.icon] ?? "🏫"}</span>
                  <span>
                    <span className="kid-font block text-xl font-semibold">{p.name}</span>
                    <span className={`text-sm font-bold ${p.state === "open" ? "text-green-800" : "text-ink-soft"}`}>{STATE_TEXT[p.state]}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
