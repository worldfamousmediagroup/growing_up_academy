/**
 * The Charm Crew as modern cartoon characters, with soft shading, colored
 * eyes with highlights and light outlines to match the kid-friendly logo.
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
  eyes: string;
  outfit: string;
  trim: string;
  pants: string;
  shoes: string;
  style: "flattop" | "wavy" | "spiky" | "ponytail" | "curly" | "bun";
  glasses?: boolean;
  freckles?: boolean;
  lashes?: boolean;
  adult?: boolean;
};

export const CREW: Record<CrewSlug, Look> = {
  jordan: { name: "Jordan", skin: "#8D5A3B", hair: "#1E1410", eyes: "#5A3A22", outfit: "#5B2A86", trim: "#F2C14E", pants: "#2B2F4A", shoes: "#F7F7F7", style: "flattop" },
  maya: { name: "Maya", skin: "#C98B5F", hair: "#3A2218", eyes: "#6B4226", outfit: "#E8735A", trim: "#FFD166", pants: "#5B2A86", shoes: "#5B2A86", style: "wavy", lashes: true },
  cameron: { name: "Cameron", skin: "#F3CBA5", hair: "#D9622B", eyes: "#3E8E5E", outfit: "#2E9C93", trim: "#FFFFFF", pants: "#3D5A80", shoes: "#E8735A", style: "spiky", freckles: true },
  sofia: { name: "Sofia", skin: "#DDA77E", hair: "#22160F", eyes: "#7A5230", outfit: "#D9A441", trim: "#FFFFFF", pants: "#1F2A4D", shoes: "#E8735A", style: "ponytail", lashes: true },
  elijah: { name: "Elijah", skin: "#5E3B26", hair: "#140D09", eyes: "#4A2E1C", outfit: "#6FB7E8", trim: "#FFFFFF", pants: "#3B4A6B", shoes: "#F2C14E", style: "curly", glasses: true },
  "ms-grace": { name: "Ms. Grace", skin: "#A8693F", hair: "#2A1A12", eyes: "#5A3A22", outfit: "#1F2A4D", trim: "#D9A441", pants: "#1F2A4D", shoes: "#D9A441", style: "bun", adult: true, lashes: true },
};

/** Lightens (amt > 0) or darkens (amt < 0) a hex color. */
function tone(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(amt > 0 ? c + (255 - c) * amt : c * (1 + amt)));
  return `#${ch.map((c) => Math.max(0, Math.min(255, c)).toString(16).padStart(2, "0")).join("")}`;
}

/** Soft gradients that give each character light and depth. Ids are per character, so repeats are identical. */
function Shading({ id, look }: { id: string; look: Look }) {
  const lin = (name: string, color: string) => (
    <linearGradient id={`${id}-${name}`} x1="0" x2="1" y1="0" y2="0.35">
      <stop offset="0" stopColor={tone(color, 0.22)} />
      <stop offset="0.55" stopColor={color} />
      <stop offset="1" stopColor={tone(color, -0.28)} />
    </linearGradient>
  );
  return (
    <defs>
      <radialGradient id={`${id}-skin`} cx="0.38" cy="0.32" r="0.75">
        <stop offset="0" stopColor={tone(look.skin, 0.18)} />
        <stop offset="0.6" stopColor={look.skin} />
        <stop offset="1" stopColor={tone(look.skin, -0.22)} />
      </radialGradient>
      <linearGradient id={`${id}-hair`} x1="0.2" x2="0.8" y1="0" y2="1">
        <stop offset="0" stopColor={tone(look.hair, 0.28)} />
        <stop offset="0.5" stopColor={look.hair} />
        <stop offset="1" stopColor={tone(look.hair, -0.3)} />
      </linearGradient>
      <radialGradient id={`${id}-iris`} cx="0.5" cy="0.6" r="0.6">
        <stop offset="0" stopColor={tone(look.eyes, 0.45)} />
        <stop offset="0.7" stopColor={look.eyes} />
        <stop offset="1" stopColor={tone(look.eyes, -0.45)} />
      </radialGradient>
      <radialGradient id={`${id}-blush`}>
        <stop offset="0" stopColor="#FF6F7D" stopOpacity="0.45" />
        <stop offset="1" stopColor="#FF6F7D" stopOpacity="0" />
      </radialGradient>
      {lin("outfit", look.outfit)}
      {lin("pants", look.pants)}
      {lin("shoes", look.shoes)}
    </defs>
  );
}

const LINE = "#3A2418";
/** Bold dark-brown outlines, like the characters in the logo. */
const outline = { stroke: LINE, strokeOpacity: 0.9, strokeWidth: 2, strokeLinejoin: "round" as const };

function Face({ cx, cy, r, look, mood, id }: { cx: number; cy: number; r: number; look: Look; mood: "happy" | "cheer" | "think"; id: string }) {
  const ex = r * 0.37;
  const ey = cy + r * 0.08;
  const brow = tone(look.hair, look.hair === "#D9622B" ? -0.25 : 0);
  return (
    <g>
      {/* soft shading under the hairline */}
      <ellipse cx={cx} cy={cy - r * 0.42} rx={r * 0.82} ry={r * 0.2} fill={tone(look.skin, -0.3)} opacity="0.18" />
      {/* eyes: white, colored iris, pupil, two highlights, upper lid */}
      {[-1, 1].map((s) => {
        const x = cx + s * ex;
        const look_ = mood === "think" ? r * 0.04 : 0;
        return (
          <g key={s}>
            <ellipse cx={x} cy={ey} rx={r * 0.2} ry={r * 0.25} fill="#FFFFFF" stroke={LINE} strokeOpacity="0.6" strokeWidth="1.2" />
            <ellipse cx={x} cy={ey - r * 0.12} rx={r * 0.17} ry={r * 0.07} fill={tone(look.skin, -0.35)} opacity="0.18" />
            <circle cx={x + look_} cy={ey + r * 0.03 - look_} r={r * 0.165} fill={`url(#${id}-iris)`} />
            <circle cx={x + look_} cy={ey + r * 0.04 - look_} r={r * 0.075} fill="#120A08" />
            <circle cx={x + look_ + r * 0.06} cy={ey - r * 0.04 - look_} r={r * 0.05} fill="#FFFFFF" />
            <circle cx={x + look_ - r * 0.05} cy={ey + r * 0.09 - look_} r={r * 0.022} fill="#FFFFFF" opacity="0.85" />
            <path d={`M${x - r * 0.21} ${ey - r * 0.06} q${r * 0.21} -${r * 0.3} ${r * 0.42} 0`} stroke={LINE} strokeWidth={r * 0.055} fill="none" strokeLinecap="round" />
            {look.lashes && (
              <path d={`M${x + s * r * 0.19} ${ey - r * 0.1} l${s * r * 0.09} -${r * 0.06} M${x + s * r * 0.13} ${ey - r * 0.17} l${s * r * 0.07} -${r * 0.08}`} stroke={LINE} strokeWidth={r * 0.04} strokeLinecap="round" />
            )}
            {/* eyebrow: a tapered stroke in the hair color */}
            <path
              d={`M${x - r * 0.17} ${ey - r * 0.36 + (mood === "think" && s > 0 ? -r * 0.06 : 0)} q${r * 0.17} -${r * 0.12} ${r * 0.34} ${r * 0.01}`}
              stroke={brow}
              strokeWidth={r * 0.075}
              fill="none"
              strokeLinecap="round"
            />
          </g>
        );
      })}
      {look.glasses && (
        <g fill="#FFFFFF" fillOpacity="0.12" stroke="#E0A92E" strokeWidth={r * 0.055}>
          <rect x={cx - ex - r * 0.27} y={ey - r * 0.27} width={r * 0.54} height={r * 0.5} rx={r * 0.2} />
          <rect x={cx + ex - r * 0.27} y={ey - r * 0.27} width={r * 0.54} height={r * 0.5} rx={r * 0.2} />
          <path d={`M${cx - ex + r * 0.27} ${ey - r * 0.04} q${ex - r * 0.27} -${r * 0.08} ${2 * (ex - r * 0.27)} 0`} fill="none" />
        </g>
      )}
      {/* nose: a soft shadow and a highlight */}
      <path d={`M${cx - r * 0.07} ${cy + r * 0.36} q${r * 0.07} ${r * 0.06} ${r * 0.14} 0`} stroke={tone(look.skin, -0.38)} strokeWidth={r * 0.05} fill="none" strokeLinecap="round" />
      <ellipse cx={cx + r * 0.02} cy={cy + r * 0.27} rx={r * 0.04} ry={r * 0.025} fill="#FFFFFF" opacity="0.35" />
      {/* blush */}
      <ellipse cx={cx - r * 0.6} cy={cy + r * 0.42} rx={r * 0.2} ry={r * 0.13} fill={`url(#${id}-blush)`} />
      <ellipse cx={cx + r * 0.6} cy={cy + r * 0.42} rx={r * 0.2} ry={r * 0.13} fill={`url(#${id}-blush)`} />
      {look.freckles &&
        [-1, 1].map((s) => (
          <g key={s} fill="#A0522D" opacity="0.55">
            <circle cx={cx + s * r * 0.5} cy={cy + r * 0.3} r={r * 0.025} />
            <circle cx={cx + s * r * 0.62} cy={cy + r * 0.33} r={r * 0.025} />
            <circle cx={cx + s * r * 0.56} cy={cy + r * 0.4} r={r * 0.025} />
          </g>
        ))}
      {/* mouth */}
      {mood === "think" ? (
        <path d={`M${cx - r * 0.14} ${cy + r * 0.58} q${r * 0.15} ${r * 0.07} ${r * 0.28} -${r * 0.05}`} stroke="#7A2E3A" strokeWidth={r * 0.06} fill="none" strokeLinecap="round" />
      ) : (
        <g>
          <path d={`M${cx - r * (mood === "cheer" ? 0.3 : 0.24)} ${cy + r * 0.52} q${r * (mood === "cheer" ? 0.3 : 0.24)} ${r * (mood === "cheer" ? 0.5 : 0.34)} ${r * (mood === "cheer" ? 0.6 : 0.48)} 0 z`} fill="#6E2232" stroke={LINE} strokeOpacity="0.4" strokeWidth="0.8" strokeLinejoin="round" />
          <path d={`M${cx - r * (mood === "cheer" ? 0.25 : 0.2)} ${cy + r * 0.53} h${r * (mood === "cheer" ? 0.5 : 0.4)} q-${r * 0.02} ${r * 0.08} -${r * 0.06} ${r * 0.1} h-${r * (mood === "cheer" ? 0.38 : 0.28)} q-${r * 0.04} -${r * 0.02} -${r * 0.06} -${r * 0.1} z`} fill="#FFFFFF" />
          <ellipse cx={cx} cy={cy + r * (mood === "cheer" ? 0.74 : 0.69)} rx={r * (mood === "cheer" ? 0.16 : 0.11)} ry={r * 0.06} fill="#F27A8A" />
        </g>
      )}
    </g>
  );
}

function HairBack({ look, cx, cy, r, fill }: { look: Look; cx: number; cy: number; r: number; fill: string }) {
  if (look.style === "wavy")
    return <path d={`M${cx - r * 1.06} ${cy - r * 0.1} q-${r * 0.2} ${r * 1.25} ${r * 0.2} ${r * 1.62} q${r * 0.2} ${r * 0.1} ${r * 0.35} -${r * 0.05} h${r * 1.0} q${r * 0.18} ${r * 0.12} ${r * 0.35} ${r * 0.05} q${r * 0.42} -${r * 0.4} ${r * 0.22} -${r * 1.62} z`} fill={fill} {...outline} />;
  if (look.style === "ponytail")
    return <path d={`M${cx + r * 0.55} ${cy - r * 0.92} q${r * 1.05} -${r * 0.12} ${r * 0.82} ${r * 1.2} q-${r * 0.12} ${r * 0.25} -${r * 0.22} ${r * 0.05} q-${r * 0.05} -${r * 0.65} -${r * 0.6} -${r * 0.8} z`} fill={fill} {...outline} />;
  if (look.style === "bun") return <circle cx={cx} cy={cy - r * 1.1} r={r * 0.44} fill={fill} {...outline} />;
  return null;
}

function HairFront({ look, cx, cy, r, fill }: { look: Look; cx: number; cy: number; r: number; fill: string }) {
  const sheen = (d: string) => <path d={d} stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth={r * 0.07} fill="none" strokeLinecap="round" />;
  switch (look.style) {
    case "flattop":
      return (
        <g>
          <path d={`M${cx - r * 0.98} ${cy - r * 0.05} q-${r * 0.08} -${r * 0.8} ${r * 0.28} -${r * 1.05} q${r * 0.7} -${r * 0.18} ${r * 1.4} 0 q${r * 0.36} ${r * 0.25} ${r * 0.28} ${r * 1.05} q-${r * 0.3} -${r * 0.48} -${r * 0.98} -${r * 0.52} q-${r * 0.68} ${r * 0.04} -${r * 0.98} ${r * 0.52} z`} fill={fill} {...outline} />
          {sheen(`M${cx - r * 0.5} ${cy - r * 0.92} q${r * 0.3} -${r * 0.1} ${r * 0.6} -${r * 0.04}`)}
        </g>
      );
    case "wavy":
      return (
        <g>
          <path d={`M${cx - r * 1.04} ${cy + r * 0.15} q-${r * 0.08} -${r * 1.2} ${r * 1.04} -${r * 1.2} q${r * 1.12} 0 ${r * 1.04} ${r * 1.2} q-${r * 0.25} -${r * 0.55} -${r * 0.68} -${r * 0.66} q-${r * 0.32} ${r * 0.24} -${r * 0.74} ${r * 0.12} q-${r * 0.42} ${r * 0.1} -${r * 0.66} ${r * 0.54} z`} fill={fill} {...outline} />
          <path d={`M${cx - r * 0.86} ${cy - r * 0.6} q${r * 0.86} -${r * 0.58} ${r * 1.72} 0`} stroke={look.trim} strokeWidth={r * 0.15} fill="none" strokeLinecap="round" />
          <circle cx={cx + r * 0.56} cy={cy - r * 0.8} r={r * 0.12} fill="#2E9C93" stroke="#FFFFFF" strokeWidth={r * 0.03} />
          {sheen(`M${cx - r * 0.7} ${cy - r * 0.4} q-${r * 0.12} ${r * 0.4} -${r * 0.04} ${r * 0.8}`)}
        </g>
      );
    case "spiky":
      return (
        <g>
          <path d={`M${cx - r * 1.0} ${cy - r * 0.02} q-${r * 0.12} -${r * 0.5} ${r * 0.05} -${r * 0.7} q-${r * 0.05} -${r * 0.25} ${r * 0.2} -${r * 0.35} q${r * 0.1} -${r * 0.3} ${r * 0.45} -${r * 0.25} q${r * 0.25} -${r * 0.25} ${r * 0.55} -${r * 0.05} q${r * 0.35} -${r * 0.12} ${r * 0.55} ${r * 0.18} q${r * 0.3} ${r * 0.05} ${r * 0.3} ${r * 0.35} q${r * 0.22} ${r * 0.3} ${r * 0.0} ${r * 0.8} q-${r * 0.45} -${r * 0.62} -${r * 1.05} -${r * 0.5} q-${r * 0.55} ${r * 0.06} -${r * 1.05} ${r * 0.62} z`} fill={fill} {...outline} />
          <path d={`M${cx - r * 0.5} ${cy - r * 0.55} q${r * 0.2} -${r * 0.25} ${r * 0.05} -${r * 0.5} M${cx + r * 0.1} ${cy - r * 0.62} q${r * 0.15} -${r * 0.3} ${r * 0.0} -${r * 0.5}`} stroke={tone(look.hair, -0.3)} strokeWidth={r * 0.05} fill="none" strokeLinecap="round" />
          {sheen(`M${cx - r * 0.3} ${cy - r * 0.95} q${r * 0.3} -${r * 0.12} ${r * 0.55} 0`)}
        </g>
      );
    case "ponytail":
      return (
        <g>
          <path d={`M${cx - r * 1.02} ${cy + r * 0.05} q-${r * 0.08} -${r * 1.1} ${r * 1.02} -${r * 1.1} q${r * 1.1} 0 ${r * 1.02} ${r * 1.05} q-${r * 0.5} -${r * 0.72} -${r * 1.22} -${r * 0.58} q-${r * 0.52} ${r * 0.14} -${r * 0.82} ${r * 0.63} z`} fill={fill} {...outline} />
          <circle cx={cx + r * 0.62} cy={cy - r * 0.86} r={r * 0.15} fill="#E8735A" stroke="#FFFFFF" strokeWidth={r * 0.03} />
          {sheen(`M${cx - r * 0.55} ${cy - r * 0.75} q${r * 0.35} -${r * 0.25} ${r * 0.75} -${r * 0.2}`)}
        </g>
      );
    case "curly":
      return (
        <g>
          {[-0.92, -0.64, -0.32, 0, 0.32, 0.64, 0.92].map((s, i) => (
            <circle key={i} cx={cx + s * r} cy={cy - r * (0.55 + 0.32 * Math.cos(s * 1.3))} r={r * 0.31} fill={fill} {...outline} />
          ))}
          {[-0.6, -0.15, 0.3].map((s, i) => (
            <circle key={i} cx={cx + s * r} cy={cy - r * (0.78 + 0.2 * Math.cos(s))} r={r * 0.08} fill="#FFFFFF" opacity="0.18" />
          ))}
        </g>
      );
    case "bun":
      return (
        <g>
          <path d={`M${cx - r * 1.02} ${cy + r * 0.08} q-${r * 0.08} -${r * 1.14} ${r * 1.02} -${r * 1.14} q${r * 1.1} 0 ${r * 1.02} ${r * 1.1} q-${r * 0.25} -${r * 0.62} -${r * 0.92} -${r * 0.74} q-${r * 0.45} ${r * 0.46} -${r * 1.12} ${r * 0.78} z`} fill={fill} {...outline} />
          <rect x={cx - r * 0.42} y={cy - r * 1.04} width={r * 0.84} height={r * 0.12} rx={r * 0.06} fill="#D9A441" />
          {sheen(`M${cx - r * 0.6} ${cy - r * 0.65} q${r * 0.3} -${r * 0.3} ${r * 0.7} -${r * 0.3}`)}
        </g>
      );
  }
}

/**
 * One Charm Crew member, drawn with soft shading in a modern cartoon style.
 * `size` is the height in pixels. `wave` raises an arm. Decorative unless `label` is given.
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
  const id = `crew-${slug}`;
  const adult = !!look.adult;
  const cx = 60;
  const cy = adult ? 46 : 54;
  const r = adult ? 31 : 44;
  const bodyTop = adult ? 82 : 100;
  const bodyBottom = adult ? 178 : 158;
  const skin = `url(#${id}-skin)`;
  const hair = `url(#${id}-hair)`;
  const outfit = `url(#${id}-outfit)`;
  /** An arm from the shoulder to the hand: an outlined sleeve with a highlight, ending in a shaded hand. */
  const arm = (sx: number, sy: number, hx: number, hy: number) => (
    <g>
      <path d={`M${sx} ${sy} L${hx} ${hy}`} stroke={LINE} strokeOpacity="0.9" strokeWidth="17" strokeLinecap="round" />
      <path d={`M${sx} ${sy} L${hx} ${hy}`} stroke={look.outfit} strokeWidth="13" strokeLinecap="round" />
      <path d={`M${sx - 2} ${sy + 2} L${hx - 2} ${hy + (hy < sy ? 6 : -6)}`} stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="3" strokeLinecap="round" />
      <circle cx={hx} cy={hy} r="7.5" fill={skin} {...outline} />
      <circle cx={hx - 2} cy={hy - 2.5} r="2.2" fill="#FFFFFF" opacity="0.25" />
    </g>
  );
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
      <Shading id={id} look={look} />
      <ellipse cx="60" cy="203" rx="36" ry="6" fill="#1B2A4A" opacity="0.16" />
      <HairBack look={look} cx={cx} cy={cy} r={r} fill={hair} />
      {/* legs and sneakers */}
      {adult ? (
        <g>
          <rect x="47" y="170" width="10" height="27" rx="5" fill={skin} {...outline} />
          <rect x="63" y="170" width="10" height="27" rx="5" fill={skin} {...outline} />
        </g>
      ) : (
        <g>
          <path d="M43 148 h15 l-1 48 h-12 z" fill={`url(#${id}-pants)`} {...outline} />
          <path d="M62 148 h15 l-2 48 h-12 z" fill={`url(#${id}-pants)`} {...outline} />
          <path d="M45 150 v40" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {[49, 71].map((x, i) => (
        <g key={x}>
          <path d={`M${x - 12} 200 q0 -9 ${i ? 9 : 7} -9 h${i ? 7 : 9} q8 0 8 9 z`} fill={`url(#${id}-shoes)`} {...outline} />
          <path d={`M${x - 12} 200 h24`} stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ))}
      {/* back arm */}
      {adult ? arm(44, bodyTop + 8, 22, bodyTop + 58) : arm(41, bodyTop + 10, 24, bodyTop + 46)}
      {/* body */}
      {adult ? (
        <path d={`M40 ${bodyTop} q20 -9 40 0 q4 2 5 8 l10 ${bodyBottom - bodyTop - 8} q-35 8 -70 0 l10 ${-(bodyBottom - bodyTop - 8)} q1 -6 5 -8 z`} fill={outfit} {...outline} />
      ) : (
        <path d={`M36 ${bodyTop + 10} q0 -11 12 -12 h24 q12 1 12 12 v${bodyBottom - bodyTop - 18} q0 10 -10 10 h-28 q-10 0 -10 -10 z`} fill={outfit} {...outline} />
      )}
      {/* fold shadows and sheen */}
      <path d={`M${adult ? 74 : 76} ${bodyTop + 14} q3 ${adult ? 40 : 22} -2 ${adult ? 72 : 40}`} stroke="#000" strokeOpacity="0.12" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d={`M${adult ? 46 : 42} ${bodyTop + 10} q-2 14 0 26`} stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* outfit details */}
      {slug === "jordan" && <path d={`M60 ${bodyTop + 16} l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z`} fill={look.trim} stroke="#B98A1E" strokeWidth="0.8" />}
      {slug === "jordan" && <path d={`M52 ${bodyTop + 4} v12 M68 ${bodyTop + 4} v12`} stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="1.6" strokeLinecap="round" />}
      {slug === "maya" && <path d={`M37 ${bodyTop + 32} h46`} stroke={look.trim} strokeWidth="5" />}
      {slug === "cameron" && <circle cx="60" cy={bodyTop + 24} r="8.5" fill="none" stroke={look.trim} strokeWidth="3.5" />}
      {slug === "cameron" && <path d={`M46 ${bodyTop + 40} h28 v8 q-14 5 -28 0 z`} fill="#000" opacity="0.1" />}
      {slug === "sofia" && <path d={`M44 ${bodyTop + 2} q16 14 32 0`} stroke={look.trim} strokeWidth="4" fill="none" strokeLinecap="round" />}
      {slug === "elijah" && <path d={`M37 ${bodyTop + 22} h46 M37 ${bodyTop + 34} h46`} stroke={look.trim} strokeWidth="3" opacity="0.75" />}
      {slug === "ms-grace" && <path d={`M48 ${bodyTop + 2} q12 12 24 0`} stroke={look.trim} strokeWidth="2.5" fill="none" />}
      {slug === "ms-grace" && <circle cx="60" cy={bodyTop + 11} r="3.5" fill={look.trim} stroke="#FFF3C4" strokeWidth="1" />}
      {/* front arm */}
      {wave
        ? adult
          ? arm(76, bodyTop + 6, 104, bodyTop - 32)
          : arm(79, bodyTop + 8, 101, bodyTop - 38)
        : adult
          ? arm(76, bodyTop + 8, 98, bodyTop + 58)
          : arm(79, bodyTop + 10, 96, bodyTop + 46)}
      {/* neck with a shadow under the chin */}
      <rect x="53" y={cy + r - 8} width="14" height="14" rx="5" fill={skin} />
      <ellipse cx="60" cy={cy + r - 1} rx="8" ry="3.5" fill={tone(look.skin, -0.35)} opacity="0.45" />
      {/* ears */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <ellipse cx={cx + s * r * 0.97} cy={cy + r * 0.15} rx={r * 0.17} ry={r * 0.21} fill={skin} {...outline} />
          <ellipse cx={cx + s * r * 0.98} cy={cy + r * 0.15} rx={r * 0.07} ry={r * 0.1} fill={tone(look.skin, -0.3)} opacity="0.5" />
        </g>
      ))}
      {(slug === "sofia" || slug === "ms-grace") && (
        <g fill="none" stroke={slug === "sofia" ? "#F2C14E" : "#F6E7C8"} strokeWidth="2">
          <circle cx={cx - r * 0.98} cy={cy + r * 0.44} r={r * 0.11} />
          <circle cx={cx + r * 0.98} cy={cy + r * 0.44} r={r * 0.11} />
        </g>
      )}
      {/* head */}
      <path d={`M${cx - r} ${cy - r * 0.05} q0 -${r * 0.95} ${r} -${r * 0.95} q${r} 0 ${r} ${r * 0.95} q0 ${r * 0.62} -${r * 0.42} ${r * 0.88} q-${r * 0.58} ${r * 0.24} -${r * 1.16} 0 q-${r * 0.42} -${r * 0.26} -${r * 0.42} -${r * 0.88} z`} fill={skin} {...outline} />
      <HairFront look={look} cx={cx} cy={cy} r={r} fill={hair} />
      <Face cx={cx} cy={cy} r={r} look={look} mood={mood} id={id} />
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
