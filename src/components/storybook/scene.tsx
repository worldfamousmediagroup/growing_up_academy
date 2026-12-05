import { CREW, CrewCharacter, type CrewSlug } from "@/components/crew";
import type { BookCharacter } from "@/lib/catalog";

/**
 * Draft scene art: a simple backdrop with the cartoon Charm Crew. Character
 * looks are drafts until the owner approves the illustrator's sheets; the
 * page data stays the same when final art arrives.
 */
const BACKDROPS: Record<string, { sky: string; ground: string; label: string }> = {
  title: { sky: "#1F2A4D", ground: "#5B2A86", label: "Title page" },
  gate: { sky: "#BFE3F7", ground: "#7DB462", label: "The academy gates" },
  hallway: { sky: "#F6E7C8", ground: "#D9A441", label: "The Charm School doors" },
  classroom: { sky: "#FBF6EA", ground: "#E8D9B5", label: "The classroom" },
  snack: { sky: "#FDEBD9", ground: "#E8735A", label: "Snack time" },
  library: { sky: "#E9E2F4", ground: "#8B6BB5", label: "The classroom door" },
  sunset: { sky: "#F7B57A", ground: "#5B2A86", label: "Going home" },
  dining: { sky: "#F6E7C8", ground: "#8B5E3C", label: "The dining room" },
  restaurant: { sky: "#E9DCEB", ground: "#7A4E6E", label: "The restaurant" },
  home: { sky: "#FDF1DC", ground: "#C9A27A", label: "At home" },
  playground: { sky: "#BFE3F7", ground: "#E8C07A", label: "The playground" },
  garden: { sky: "#CDEBF5", ground: "#5E9E4A", label: "The academy garden" },
};

export function Scene({
  scene,
  cast,
  characters,
  speaking,
}: {
  scene: string;
  cast: string[];
  characters: BookCharacter[];
  speaking?: string | null;
}) {
  const backdrop = BACKDROPS[scene] ?? BACKDROPS.classroom;
  const people = cast.map((slug) => characters.find((c) => c.slug === slug)).filter((c): c is BookCharacter => !!c);
  return (
    <figure className="relative self-start overflow-hidden rounded-3xl" aria-label={`${backdrop.label}. ${people.map((p) => p.name).join(", ")}`}>
      <svg viewBox="0 0 160 90" className="block h-auto w-full" role="presentation">
        <rect width="160" height="90" fill={backdrop.sky} />
        <ellipse cx="30" cy="14" rx="12" ry="4.5" fill="#fff" opacity="0.7" />
        <ellipse cx="120" cy="10" rx="10" ry="4" fill="#fff" opacity="0.6" />
        <path d="M0 64 Q 40 56 80 62 T 160 60 V90 H0 Z" fill={backdrop.ground} opacity="0.6" />
        {scene === "gate" && <path d="M40 62 V28 Q80 8 120 28 V62" fill="none" stroke="#D9A441" strokeWidth="3" />}
        {scene === "sunset" && <circle cx="125" cy="30" r="14" fill="#FFD27A" />}
        {(scene === "dining" || scene === "restaurant") && <rect x="20" y="66" width="120" height="6" rx="2" fill="#FFFFFF" opacity="0.85" />}
        {scene === "garden" && [18, 40, 120, 142].map((x) => <circle key={x} cx={x} cy="70" r="4" fill="#E8735A" />)}
        {scene === "title" && <text x="80" y="22" textAnchor="middle" fontSize="7" fill="#F6E7C8" fontFamily="serif">Growing Up Academy</text>}
      </svg>
      <div className="absolute inset-x-0 bottom-[3%] flex items-end justify-center gap-[2%] px-[4%]" aria-hidden="true">
        {people.map((p) => {
          const active = speaking === p.slug;
          return (
            <div key={p.slug} className={`flex flex-col items-center transition-transform ${active ? "-translate-y-[6%] scale-105" : ""}`} style={{ width: `${Math.min(18, 80 / Math.max(people.length, 1))}%` }}>
              {p.slug in CREW ? (
                <CrewCharacter slug={p.slug as CrewSlug} size={400} mood={active ? "cheer" : "happy"} wave={active} className="mx-auto h-auto w-[55%]" />
              ) : (
                <span className="grid aspect-square w-3/5 place-items-center rounded-full text-xl font-bold text-white" style={{ background: p.color }}>{p.name[0]}</span>
              )}
              <span className={`kid-font mt-0.5 rounded-full px-2 text-[clamp(0.6rem,1.4vw,0.9rem)] font-semibold ${active ? "bg-white text-royal" : "bg-white/70 text-ink"}`}>{p.name}</span>
            </div>
          );
        })}
      </div>
      <figcaption className="absolute right-3 top-3 rounded-full bg-white/85 px-2.5 py-0.5 text-xs font-bold text-ink-soft">Draft art</figcaption>
    </figure>
  );
}
