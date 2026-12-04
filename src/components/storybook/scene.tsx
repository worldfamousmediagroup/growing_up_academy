import type { BookCharacter } from "@/lib/catalog";

/**
 * Placeholder scene art. Character appearances are not approved yet, so each
 * character is a plain token in their signature color with their initial.
 * Replaced by the illustrator's approved artwork later; the page data stays.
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
  const gap = 100 / (people.length + 1);
  return (
    <figure className="relative overflow-hidden rounded-3xl" aria-label={`${backdrop.label}. ${people.map((p) => p.name).join(", ")}`}>
      <svg viewBox="0 0 160 90" className="block h-auto w-full" role="presentation">
        <rect width="160" height="90" fill={backdrop.sky} />
        <rect y="62" width="160" height="28" fill={backdrop.ground} opacity="0.55" />
        {scene === "gate" && <path d="M40 62 V28 Q80 8 120 28 V62" fill="none" stroke="#D9A441" strokeWidth="3" />}
        {scene === "sunset" && <circle cx="125" cy="30" r="14" fill="#FFD27A" />}
        {(scene === "dining" || scene === "restaurant") && <rect x="20" y="58" width="120" height="6" rx="2" fill="#FFFFFF" opacity="0.85" />}
        {scene === "garden" && [18, 40, 120, 142].map((x) => <circle key={x} cx={x} cy="64" r="4" fill="#E8735A" />)}
        {scene === "title" && <text x="80" y="22" textAnchor="middle" fontSize="7" fill="#F6E7C8" fontFamily="serif">Growing Up Academy</text>}
        {people.map((p, i) => {
          const x = gap * (i + 1) * 1.6;
          const active = speaking === p.slug;
          return (
            <g key={p.slug} transform={`translate(${x} ${active ? 50 : 53})`}>
              <ellipse cx="0" cy="18" rx="9" ry="2.5" fill="#000" opacity="0.12" />
              <rect x="-7" y="0" width="14" height="17" rx="6" fill={p.color} />
              <circle cx="0" cy="-6" r="7.5" fill={p.color} stroke={active ? "#FFFFFF" : "none"} strokeWidth="1.4" />
              <text y="-3.6" textAnchor="middle" fontSize="7" fontWeight="700" fill="#fff">{p.name.replace("Ms. ", "")[0]}</text>
              <text y="25" textAnchor="middle" fontSize="4.2" fontWeight="700" fill="#1F2A4D">{p.name}</text>
            </g>
          );
        })}
      </svg>
      <figcaption className="absolute right-3 top-3 rounded-full bg-white/85 px-2.5 py-0.5 text-xs font-bold text-ink-soft">Placeholder art</figcaption>
    </figure>
  );
}
