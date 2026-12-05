import Link from "next/link";
import { CrewCharacter, SpeechBubble } from "@/components/crew";
import { requireChild } from "@/lib/auth";
import { AdventurePanel } from "@/components/journey/adventure-panel";
import { visibleItems } from "@/lib/journey/adventure";
import { lockLabel } from "@/lib/campus-unlock";
import { getAdventure, getCampus, getChildLearning, type PlaceState } from "@/lib/student";

export const metadata = { title: "Campus" };

const ICONS: Record<string, string> = { hall: "🏛️", school: "🎓", dining: "🍽️", library: "📚", trophy: "🏅", star: "⭐", coin: "🪙", spark: "✨", heart: "💛", leaf: "🌿", garden: "🌻", shield: "🛡️", rocket: "🚀", flag: "🚩", cap: "🎓", rainbow: "🌈", building: "🏫", tools: "🛠️", apple: "🍎", friends: "🤝", traffic: "🚦", mountain: "⛰️" };
// Roof colors for places that are not programs.
const FEATURE_COLOR: Record<string, string> = { welcome: "#1F8FE5", library: "#3FA9F5", achievements: "#FF7A59", trophies: "#FFC83D", graduation: "#1F2A4D", every_ability: "#36B0F5" };

const STATE_TEXT: Record<Exclude<PlaceState, "locked">, string> = { open: "Open!", coming_later: "Being built" };

/** A cartoon building with light and shade: a glossy roof, a shaded side wall, shining windows and a sign. */
function Building({ color, icon, state }: { color: string; icon: string; state: PlaceState }) {
  const open = state === "open";
  const roof = open ? color : "#9CA3AF";
  const gid = `roof-${roof.slice(1)}`;
  const line = { stroke: "#3A2418", strokeOpacity: 0.75, strokeWidth: 2, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 80 74" className="h-auto w-[4.5rem] drop-shadow-[0_6px_0_rgba(20,49,90,0.15)] lg:w-24" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.45" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.18" />
        </linearGradient>
        <linearGradient id="wall-shade" x1="0" x2="1">
          <stop offset="0.6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      <ellipse cx="40" cy="71" rx="34" ry="3" fill="#1B2A4A" opacity="0.15" />
      <rect x="10" y="30" width="60" height="40" rx="6" fill={open ? "#FFF8EC" : "#E5E7EB"} {...line} />
      <rect x="10" y="30" width="60" height="40" rx="6" fill="url(#wall-shade)" />
      <path d="M4 34 L40 6 L76 34 Z" fill={roof} {...line} />
      <path d="M4 34 L40 6 L76 34 Z" fill={`url(#${gid})`} />
      <path d="M14 30 L40 10" stroke="#fff" strokeOpacity="0.45" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="33" y="48" width="14" height="22" rx="7" fill={roof} {...line} />
      <circle cx="44" cy="60" r="1.3" fill="#FFE08A" />
      {[17, 53].map((x) => (
        <g key={x}>
          <rect x={x} y="40" width="10" height="10" rx="3" fill={open ? "#9FDBFF" : "#CBD5E1"} {...line} strokeWidth={1.5} />
          <path d={`M${x + 2} ${x === 17 ? 46 : 46} l4 -4`} stroke="#fff" strokeOpacity="0.8" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      ))}
      <circle cx="40" cy="24" r="11" fill="#fff" {...line} strokeWidth={1.5} />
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
        <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#6EC3FF" /><stop offset="1" stopColor="#DFF4FF" /></linearGradient>
        <linearGradient id="hill1" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#B9E98A" /><stop offset="1" stopColor="#93D466" /></linearGradient>
        <linearGradient id="hill2" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#9EDB6E" /><stop offset="1" stopColor="#7CC653" /></linearGradient>
        <linearGradient id="hill3" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#84CB57" /><stop offset="1" stopColor="#5EAE3E" /></linearGradient>
        <radialGradient id="sun"><stop offset="0" stopColor="#FFF3A8" /><stop offset="0.7" stopColor="#FFD54A" /><stop offset="1" stopColor="#FFC21F" /></radialGradient>
        <radialGradient id="leaf" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#7FD86A" /><stop offset="1" stopColor="#3E9A2E" /></radialGradient>
      </defs>
      <rect width="1600" height="1000" fill="url(#sky)" />
      <circle cx="1440" cy="120" r="70" fill="url(#sun)" />
      <circle cx="1440" cy="120" r="95" fill="#FFD54A" opacity="0.25" />
      {[[220, 110, 1], [700, 70, 0.8], [1100, 150, 1.1]].map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`} fill="#fff">
          <ellipse cx="0" cy="0" rx="70" ry="28" /><ellipse cx="45" cy="-18" rx="45" ry="30" /><ellipse cx="-40" cy="-10" rx="38" ry="24" />
        </g>
      ))}
      <path d="M0 360 Q 300 250 650 330 T 1600 300 V1000 H0 Z" fill="url(#hill1)" />
      <path d="M0 520 Q 400 430 800 500 T 1600 470 V1000 H0 Z" fill="url(#hill2)" />
      <path d="M0 760 Q 500 690 900 760 T 1600 740 V1000 H0 Z" fill="url(#hill3)" />
      <path d="M800 990 C 640 860, 520 820, 560 700 S 920 560, 980 470 S 820 280, 800 150" stroke="#FFF3D6" strokeWidth="46" fill="none" strokeLinecap="round" />
      <path d="M120 470 Q 800 600 1480 470" stroke="#FFF3D6" strokeWidth="34" fill="none" strokeLinecap="round" />
      {[[90, 640], [300, 900], [1250, 880], [1520, 650], [1380, 400], [140, 330], [1020, 940], [470, 420]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <rect x="-7" y="0" width="14" height="40" rx="5" fill="#8B5E3C" />
          <circle cx="0" cy="-10" r="38" fill="url(#leaf)" stroke="#2F6B22" strokeOpacity="0.5" strokeWidth="3" />
          <circle cx="-14" cy="-20" r="10" fill="#fff" opacity="0.18" />
        </g>
      ))}
      {[[600, 860], [660, 880], [1150, 620], [380, 700], [1300, 560]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r="9" fill={["#FF7A59", "#FFC83D", "#FF8FC8", "#ffffff", "#7FD0FF"][i]} /><circle r="4" fill="#FFD54A" />
        </g>
      ))}
    </svg>
  );
}

/** The interactive campus. Draft illustration until the approved campus art is ready. */
export default async function CampusPage() {
  const { token, child } = await requireChild();
  const [{ places, charm }, { profile, goals }, adventure] = await Promise.all([getCampus({ premium: child.premium, token }), getChildLearning(token), getAdventure(token)]);
  const show = (section: string) => !profile.hidden_sections.includes(section as never);
  const items = adventure ? visibleItems(adventure, child.premium) : [];
  // After the grown-up approves the plan, the child is invited to a short welcome (never forced).
  const welcomeCard = adventure && !adventure.welcome_done && (
    <Link href="/student/welcome" className="kid-font flex min-h-24 items-center gap-4 rounded-[2rem] border-4 border-white bg-sun/40 p-5 text-2xl font-semibold text-navy shadow-card transition hover:-translate-y-1">
      <span aria-hidden="true" className="text-5xl">🎉</span>
      <span>Your adventure is ready! <span className="block text-lg font-normal">Tap to start your welcome.</span></span>
    </Link>
  );
  const adventurePanel = adventure && <AdventurePanel data={adventure} items={items} goals={goals} show={show} />;
  const goalsCard = show("goals") && goals.length > 0 && (
    <section aria-labelledby="goals-heading" className="rounded-[2rem] border-4 border-white bg-white p-5 shadow-card">
      <h2 id="goals-heading" className="text-2xl text-navy">My goals</h2>
      <ul className="mt-2 space-y-2">
        {goals.map((g) => (
          <li key={g.id} className="flex items-center gap-3 text-lg"><span aria-hidden="true" className="text-2xl">⭐</span>{g.title}</li>
        ))}
      </ul>
    </section>
  );

  // The simplified home screen: only the most important things, as very large buttons.
  if (profile.simplified_dashboard) {
    const big = "kid-font flex min-h-36 flex-col items-center justify-center gap-2 rounded-[2rem] border-4 border-white p-6 text-center text-3xl font-semibold shadow-card transition hover:-translate-y-1";
    return (
      <div className="space-y-6">
        <h1 className="font-display text-4xl text-navy">Hello, {child.nickname}!</h1>
        {welcomeCard}
        <ul className="grid gap-5 sm:grid-cols-3" aria-label="What would you like to do?">
          <li><Link href="#places-heading" className={`${big} bg-sky/20 text-navy`}><span aria-hidden="true" className="text-6xl">📚</span>Keep learning</Link></li>
          {show("routines") && <li><Link href="/student/routines" className={`${big} bg-sun/25 text-navy`}><span aria-hidden="true" className="text-6xl">🗓️</span>My routines</Link></li>}
          {show("stories") && <li><Link href="/student/stories" className={`${big} bg-baby/50 text-navy`}><span aria-hidden="true" className="text-6xl">📖</span>My stories</Link></li>}
          {show("challenges") && <li><Link href="/student/achievements" className={`${big} bg-coral/20 text-navy`}><span aria-hidden="true" className="text-6xl">🎯</span>My challenges</Link></li>}
          {show("calm") && <li><Link href="/student/calm?from=%2Fstudent" className={`${big} bg-leaf/25 text-navy`}><span aria-hidden="true" className="text-6xl">🌿</span>Calm Corner</Link></li>}
        </ul>
        {adventurePanel || goalsCard}
        <section aria-labelledby="places-heading">
          <h2 id="places-heading" className="text-3xl text-navy">My places</h2>
          <ul className="mt-3 grid gap-4 sm:grid-cols-2">
            {places.filter((p) => p.state === "open").map((p) => (
              <li key={p.slug}>
                <Link href={`/student/place/${p.slug}`} className="flex min-h-20 items-center gap-4 rounded-[1.75rem] bg-white p-4 text-2xl font-semibold text-navy shadow-card">
                  <span aria-hidden="true" className="text-4xl">{ICONS[p.icon] ?? "🏫"}</span>{p.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SpeechBubble slug="ms-grace" size={140}>
          Welcome back, {child.nickname}! Where shall we explore today? Tap a building to go inside.
        </SpeechBubble>
        <h1 className="sr-only">Campus</h1>
      </div>

      {welcomeCard}
      {adventurePanel || goalsCard}

      {(show("routines") || show("stories")) && (
        <ul className="flex flex-wrap gap-3" aria-label="My tools">
          {show("routines") && <li><Link href="/student/routines" className="kid-btn kid-btn-sky min-h-12 text-lg"><span aria-hidden="true">🗓️</span> My routines</Link></li>}
          {show("stories") && <li><Link href="/student/stories" className="kid-btn kid-btn-sky min-h-12 text-lg"><span aria-hidden="true">📖</span> My social stories</Link></li>}
        </ul>
      )}

      <div className="decor relative hidden aspect-[16/10] overflow-hidden rounded-[2.5rem] border-[6px] border-white shadow-card md:block">
        <Scenery />
        <p className="absolute left-4 top-3 rounded-full bg-white/85 px-3 py-1 text-xs font-bold text-ink-soft">Draft campus art</p>
        <div className="absolute bottom-[3%] left-[3%] hidden lg:block" aria-hidden="true"><CrewCharacter slug="cameron" size={120} mood="cheer" /></div>
        <div className="absolute bottom-[3%] right-[2%] hidden lg:block" aria-hidden="true"><CrewCharacter slug="maya" size={116} wave /></div>
        {places.map((p) => {
          const color = p.program?.accent_color ?? FEATURE_COLOR[p.feature ?? ""] ?? "#1F8FE5";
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
            const color = p.program?.accent_color ?? FEATURE_COLOR[p.feature ?? ""] ?? "#1F8FE5";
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
                    <span className={`text-sm font-bold ${p.state === "open" ? "text-green-800" : "text-ink-soft"}`}>{p.state === "locked" ? `🔒 ${lockLabel(p.needs, charm)}` : STATE_TEXT[p.state]}</span>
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
