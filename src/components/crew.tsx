/**
 * The Charm Crew as friendly cartoon characters.
 *
 * DRAFT ART: these drawings are original placeholders made in code so the
 * academy feels alive while the illustrator's character sheets are prepared.
 * Personalities, ages and signature colors follow the character bible; the
 * looks are proposals for the owner to approve or replace.
 */

export type CrewSlug = "jordan" | "maya" | "cameron" | "sofia" | "elijah" | "ms-grace";

type Look = {
  name: string;
  skin: string;
  hair: string;
  outfit: string;
  trim: string;
  pants: string;
  shoes: string;
  style: "flattop" | "wavy" | "spiky" | "ponytail" | "curly" | "bun";
  glasses?: boolean;
  freckles?: boolean;
  adult?: boolean;
};

export const CREW: Record<CrewSlug, Look> = {
  jordan: { name: "Jordan", skin: "#8D5A3B", hair: "#1E1410", outfit: "#5B2A86", trim: "#F2C14E", pants: "#2B2F4A", shoes: "#F7F7F7", style: "flattop" },
  maya: { name: "Maya", skin: "#C98B5F", hair: "#3A2218", outfit: "#E8735A", trim: "#FFD166", pants: "#5B2A86", shoes: "#5B2A86", style: "wavy" },
  cameron: { name: "Cameron", skin: "#F3CBA5", hair: "#D9622B", outfit: "#2E9C93", trim: "#FFFFFF", pants: "#3D5A80", shoes: "#E8735A", style: "spiky", freckles: true },
  sofia: { name: "Sofia", skin: "#DDA77E", hair: "#22160F", outfit: "#D9A441", trim: "#FFFFFF", pants: "#1F2A4D", shoes: "#E8735A", style: "ponytail" },
  elijah: { name: "Elijah", skin: "#5E3B26", hair: "#140D09", outfit: "#6FB7E8", trim: "#FFFFFF", pants: "#3B4A6B", shoes: "#F2C14E", style: "curly", glasses: true },
  "ms-grace": { name: "Ms. Grace", skin: "#A8693F", hair: "#2A1A12", outfit: "#1F2A4D", trim: "#D9A441", pants: "#1F2A4D", shoes: "#D9A441", style: "bun", adult: true },
};

const INK = "#2A2035";

function Face({ cx, cy, r, look, mood }: { cx: number; cy: number; r: number; look: Look; mood: "happy" | "cheer" | "think" }) {
  const ex = r * 0.38;
  const ey = cy + r * 0.05;
  return (
    <g>
      {/* eyes */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <ellipse cx={cx + s * ex} cy={ey} rx={r * 0.15} ry={r * 0.19} fill="#fff" />
          <circle cx={cx + s * ex + r * 0.02} cy={ey + r * 0.03} r={r * 0.1} fill={INK} />
          <circle cx={cx + s * ex + r * 0.06} cy={ey - r * 0.03} r={r * 0.035} fill="#fff" />
          <path
            d={`M${cx + s * ex - r * 0.14} ${ey - r * 0.3} q${r * 0.14} ${mood === "think" && s > 0 ? -r * 0.14 : -r * 0.08} ${r * 0.28} 0`}
            stroke={look.hair === "#D9622B" ? "#A4441B" : INK}
            strokeWidth={r * 0.06}
            fill="none"
            strokeLinecap="round"
          />
        </g>
      ))}
      {look.glasses && (
        <g stroke="#F2C14E" strokeWidth={r * 0.06} fill="none">
          <circle cx={cx - ex} cy={ey} r={r * 0.25} />
          <circle cx={cx + ex} cy={ey} r={r * 0.25} />
          <path d={`M${cx - ex + r * 0.25} ${ey} h${2 * ex - r * 0.5}`} />
        </g>
      )}
      {/* cheeks */}
      <circle cx={cx - r * 0.6} cy={cy + r * 0.38} r={r * 0.14} fill="#FF7A8A" opacity="0.35" />
      <circle cx={cx + r * 0.6} cy={cy + r * 0.38} r={r * 0.14} fill="#FF7A8A" opacity="0.35" />
      {look.freckles &&
        [-1, 1].map((s) => (
          <g key={s} fill="#B5651D" opacity="0.6">
            <circle cx={cx + s * r * 0.55} cy={cy + r * 0.22} r={r * 0.03} />
            <circle cx={cx + s * r * 0.66} cy={cy + r * 0.28} r={r * 0.03} />
            <circle cx={cx + s * r * 0.5} cy={cy + r * 0.32} r={r * 0.03} />
          </g>
        ))}
      {/* mouth */}
      {mood === "cheer" ? (
        <path d={`M${cx - r * 0.25} ${cy + r * 0.38} q${r * 0.25} ${r * 0.42} ${r * 0.5} 0 z`} fill="#7A2E3A" />
      ) : mood === "think" ? (
        <path d={`M${cx - r * 0.12} ${cy + r * 0.45} q${r * 0.14} ${r * 0.06} ${r * 0.26} -${r * 0.04}`} stroke={INK} strokeWidth={r * 0.06} fill="none" strokeLinecap="round" />
      ) : (
        <path d={`M${cx - r * 0.24} ${cy + r * 0.38} q${r * 0.24} ${r * 0.28} ${r * 0.48} 0`} stroke={INK} strokeWidth={r * 0.07} fill="none" strokeLinecap="round" />
      )}
    </g>
  );
}

function HairBack({ look, cx, cy, r }: { look: Look; cx: number; cy: number; r: number }) {
  if (look.style === "wavy")
    return <path d={`M${cx - r * 1.02} ${cy} q-${r * 0.1} ${r * 1.2} ${r * 0.25} ${r * 1.5} h${r * 1.54} q${r * 0.35} -${r * 0.3} ${r * 0.25} -${r * 1.5} z`} fill={look.hair} />;
  if (look.style === "ponytail")
    return <path d={`M${cx + r * 0.55} ${cy - r * 0.9} q${r * 0.95} -${r * 0.1} ${r * 0.75} ${r * 1.1} q-${r * 0.05} -${r * 0.6} -${r * 0.55} -${r * 0.75} z`} fill={look.hair} />;
  return null;
}

function HairFront({ look, cx, cy, r }: { look: Look; cx: number; cy: number; r: number }) {
  const top = cy - r;
  switch (look.style) {
    case "flattop":
      return <path d={`M${cx - r * 0.95} ${cy - r * 0.1} q-${r * 0.05} -${r * 0.75} ${r * 0.3} -${r * 1.0} h${r * 1.3} q${r * 0.35} ${r * 0.25} ${r * 0.3} ${r * 1.0} q-${r * 0.3} -${r * 0.45} -${r * 0.95} -${r * 0.5} q-${r * 0.65} ${r * 0.05} -${r * 0.95} ${r * 0.5} z`} fill={look.hair} />;
    case "wavy":
      return (
        <g>
          <path d={`M${cx - r * 1.02} ${cy + r * 0.1} q-${r * 0.05} -${r * 1.15} ${r * 1.02} -${r * 1.15} q${r * 1.07} 0 ${r * 1.02} ${r * 1.15} q-${r * 0.3} -${r * 0.5} -${r * 0.7} -${r * 0.6} q-${r * 0.3} ${r * 0.2} -${r * 0.7} ${r * 0.1} q-${r * 0.4} ${r * 0.1} -${r * 0.64} ${r * 0.5} z`} fill={look.hair} />
          <path d={`M${cx - r * 0.85} ${cy - r * 0.6} q${r * 0.85} -${r * 0.55} ${r * 1.7} 0`} stroke={look.trim} strokeWidth={r * 0.16} fill="none" strokeLinecap="round" />
          <circle cx={cx + r * 0.55} cy={cy - r * 0.78} r={r * 0.12} fill="#2E9C93" />
        </g>
      );
    case "spiky":
      return <path d={`M${cx - r * 0.98} ${cy - r * 0.05} l-${r * 0.08} -${r * 0.55} l${r * 0.25} ${r * 0.08} l${r * 0.05} -${r * 0.55} l${r * 0.3} ${r * 0.2} l${r * 0.2} -${r * 0.5} l${r * 0.28} ${r * 0.3} l${r * 0.3} -${r * 0.42} l${r * 0.2} ${r * 0.42} l${r * 0.35} -${r * 0.25} l${r * 0.05} ${r * 0.5} l${r * 0.3} -${r * 0.05} l-${r * 0.1} ${r * 0.85} q-${r * 0.5} -${r * 0.55} -${r * 1.0} -${r * 0.45} q-${r * 0.6} ${r * 0.05} -${r * 0.98} ${r * 0.47} z`} fill={look.hair} />;
    case "ponytail":
      return (
        <g>
          <path d={`M${cx - r * 1.0} ${cy} q-${r * 0.05} -${r * 1.05} ${r * 1.0} -${r * 1.05} q${r * 1.05} 0 ${r * 1.0} ${r * 1.0} q-${r * 0.55} -${r * 0.7} -${r * 1.2} -${r * 0.55} q-${r * 0.5} ${r * 0.15} -${r * 0.8} ${r * 0.6} z`} fill={look.hair} />
          <circle cx={cx + r * 0.6} cy={top + r * 0.12} r={r * 0.16} fill="#E8735A" />
        </g>
      );
    case "curly":
      return (
        <g fill={look.hair}>
          {[-0.9, -0.62, -0.3, 0, 0.3, 0.62, 0.9].map((s, i) => (
            <circle key={i} cx={cx + s * r} cy={cy - r * (0.55 + 0.3 * Math.cos(s * 1.3))} r={r * 0.3} />
          ))}
        </g>
      );
    case "bun":
      return (
        <g fill={look.hair}>
          <circle cx={cx} cy={top - r * 0.12} r={r * 0.42} />
          <path d={`M${cx - r * 1.0} ${cy + r * 0.05} q-${r * 0.05} -${r * 1.1} ${r * 1.0} -${r * 1.1} q${r * 1.05} 0 ${r * 1.0} ${r * 1.05} q-${r * 0.25} -${r * 0.6} -${r * 0.9} -${r * 0.72} q-${r * 0.45} ${r * 0.45} -${r * 1.1} ${r * 0.77} z`} />
          <rect x={cx - r * 0.42} y={top - r * 0.02} width={r * 0.84} height={r * 0.12} rx={r * 0.06} fill="#D9A441" />
        </g>
      );
  }
}

/**
 * One Charm Crew member. `size` is the height in pixels. `wave` raises an arm.
 * Decorative unless `label` is given.
 */
export function CrewCharacter({
  slug,
  size = 160,
  mood = "happy",
  wave = false,
  label,
  className = "",
}: {
  slug: CrewSlug;
  size?: number;
  mood?: "happy" | "cheer" | "think";
  wave?: boolean;
  label?: string;
  className?: string;
}) {
  const look = CREW[slug];
  const adult = !!look.adult;
  const cx = 60;
  const cy = adult ? 48 : 60;
  const r = adult ? 28 : 36;
  const bodyTop = adult ? 82 : 100;
  const bodyBottom = adult ? 178 : 160;
  return (
    <svg
      viewBox="0 0 120 210"
      height={size}
      width={(size * 120) / 210}
      role={label ? "img" : "presentation"}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`overflow-visible ${className}`}
    >
      <ellipse cx="60" cy="203" rx="34" ry="6" fill="#000" opacity="0.12" />
      <HairBack look={look} cx={cx} cy={cy} r={r} />
      {/* legs and shoes */}
      {!adult && (
        <g>
          <rect x="44" y="150" width="13" height="46" rx="6" fill={look.pants} />
          <rect x="63" y="150" width="13" height="46" rx="6" fill={look.pants} />
        </g>
      )}
      {adult && (
        <g>
          <rect x="47" y="170" width="9" height="26" rx="4" fill={look.skin} />
          <rect x="64" y="170" width="9" height="26" rx="4" fill={look.skin} />
        </g>
      )}
      <ellipse cx="49" cy="198" rx="11" ry="6" fill={look.shoes} stroke={INK} strokeOpacity="0.15" />
      <ellipse cx="71" cy="198" rx="11" ry="6" fill={look.shoes} stroke={INK} strokeOpacity="0.15" />
      {/* arms */}
      <rect x="22" y={bodyTop + 6} width="13" height={adult ? 56 : 46} rx="6.5" fill={look.outfit} transform={`rotate(12 28 ${bodyTop + 6})`} />
      <circle cx={adult ? 18 : 20} cy={bodyTop + (adult ? 60 : 50)} r="7" fill={look.skin} />
      {wave ? (
        <g>
          <rect x="85" y={bodyTop - 40} width="13" height="48" rx="6.5" fill={look.outfit} transform={`rotate(20 92 ${bodyTop + 6})`} />
          <circle cx="104" cy={bodyTop - 42} r="8" fill={look.skin} />
        </g>
      ) : (
        <g>
          <rect x="85" y={bodyTop + 6} width="13" height={adult ? 56 : 46} rx="6.5" fill={look.outfit} transform={`rotate(-12 92 ${bodyTop + 6})`} />
          <circle cx={adult ? 102 : 100} cy={bodyTop + (adult ? 60 : 50)} r="7" fill={look.skin} />
        </g>
      )}
      {/* body */}
      {adult ? (
        <path d={`M38 ${bodyTop} q22 -8 44 0 l12 ${bodyBottom - bodyTop} h-68 z`} fill={look.outfit} />
      ) : (
        <rect x="34" y={bodyTop} width="52" height={bodyBottom - bodyTop} rx="20" fill={look.outfit} />
      )}
      {/* outfit details */}
      {slug === "jordan" && <path d={`M60 ${bodyTop + 14} l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z`} fill={look.trim} />}
      {slug === "maya" && <path d={`M34 ${bodyTop + 30} h52`} stroke={look.trim} strokeWidth="5" />}
      {slug === "cameron" && <circle cx="60" cy={bodyTop + 24} r="9" fill="none" stroke={look.trim} strokeWidth="4" />}
      {slug === "sofia" && <path d={`M40 ${bodyTop + 4} q20 16 40 0`} stroke={look.trim} strokeWidth="4" fill="none" />}
      {slug === "elijah" && <path d={`M34 ${bodyTop + 22} h52 M34 ${bodyTop + 34} h52`} stroke={look.trim} strokeWidth="3" opacity="0.7" />}
      {slug === "ms-grace" && <path d={`M46 ${bodyTop + 4} q14 12 28 0`} stroke={look.trim} strokeWidth="3" fill="none" />}
      {slug === "ms-grace" && <circle cx="60" cy={bodyTop + 12} r="3.5" fill={look.trim} />}
      {/* neck, hair behind, head */}
      <rect x="53" y={cy + r - 6} width="14" height="12" rx="5" fill={look.skin} />
      <circle cx={cx - r * 0.98} cy={cy + r * 0.12} r={r * 0.18} fill={look.skin} />
      <circle cx={cx + r * 0.98} cy={cy + r * 0.12} r={r * 0.18} fill={look.skin} />
      {(slug === "sofia" || slug === "ms-grace") && (
        <g fill="none" stroke={slug === "sofia" ? "#F2C14E" : "#FFFFFF"} strokeWidth="2">
          <circle cx={cx - r * 0.98} cy={cy + r * 0.42} r={r * 0.12} />
          <circle cx={cx + r * 0.98} cy={cy + r * 0.42} r={r * 0.12} />
        </g>
      )}
      <circle cx={cx} cy={cy} r={r} fill={look.skin} />
      <HairFront look={look} cx={cx} cy={cy} r={r} />
      <Face cx={cx} cy={cy} r={r} look={look} mood={mood} />
    </svg>
  );
}

/** A row of the whole Crew, for heroes and welcome screens. */
export function CrewLineup({ size = 150, className = "", withGrace = true }: { size?: number; className?: string; withGrace?: boolean }) {
  const order: { slug: CrewSlug; wave?: boolean; mood?: "happy" | "cheer" }[] = [
    { slug: "cameron", mood: "cheer" },
    { slug: "maya" },
    ...(withGrace ? [{ slug: "ms-grace" as CrewSlug, wave: true }] : []),
    { slug: "jordan", wave: !withGrace },
    { slug: "sofia", mood: "cheer" },
    { slug: "elijah" },
  ];
  return (
    <div className={`flex items-end justify-center ${className}`} aria-hidden="true">
      {order.map((c, i) => (
        <div key={c.slug} className="crew-bob -mx-1 sm:-mx-0.5" style={{ animationDelay: `${i * 0.18}s` }}>
          <CrewCharacter slug={c.slug} size={c.slug === "ms-grace" ? size * 1.12 : size * (c.slug === "elijah" ? 0.9 : 1)} wave={c.wave} mood={c.mood} />
        </div>
      ))}
    </div>
  );
}

/** A character with a speech bubble. */
export function SpeechBubble({ slug, children, size = 130, side = "left" }: { slug: CrewSlug; children: React.ReactNode; size?: number; side?: "left" | "right" }) {
  return (
    <div className={`flex items-end gap-3 ${side === "right" ? "flex-row-reverse" : ""}`}>
      <CrewCharacter slug={slug} size={size} wave />
      <div className="relative mb-10 max-w-md rounded-[1.75rem] border-4 border-white bg-white px-5 py-4 text-lg font-semibold text-ink shadow-card">
        <p className="kid-font text-sm font-bold uppercase tracking-wide text-royal">{CREW[slug].name}</p>
        <div>{children}</div>
        <span aria-hidden="true" className={`absolute bottom-3 size-5 rotate-45 bg-white ${side === "right" ? "-right-2" : "-left-2"}`} />
      </div>
    </div>
  );
}
