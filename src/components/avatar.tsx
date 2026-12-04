import type { AvatarChoice } from "@/lib/avatars";

const LINE = "#3A2418";
const outline = { stroke: LINE, strokeOpacity: 0.85, strokeWidth: 1.4, strokeLinejoin: "round" as const };

/** Lightens (amt > 0) or darkens (amt < 0) a hex color. */
function tone(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(amt > 0 ? c + (255 - c) * amt : c * (1 + amt)));
  return `#${ch.map((c) => Math.max(0, Math.min(255, c)).toString(16).padStart(2, "0")).join("")}`;
}

/** Hair drawn behind the head (long styles, locs, afro). */
function HairBack({ hair, color }: { hair: string; color: string }) {
  switch (hair) {
    case "long":
      return <path d="M25 44c0-20 11-29 25-29s25 9 25 29v26q-6 4-12 0H37q-6 4-12 0z" fill={color} {...outline} />;
    case "bob":
      return <path d="M25 44c0-19 11-28 25-28s25 9 25 28v14q-4 5-9 3H34q-5 2-9-3z" fill={color} {...outline} />;
    case "braids":
      return (
        <g fill={color} {...outline}>
          {[24, 69].map((x) => (
            <g key={x}>
              <rect x={x} y="38" width="8" height="34" rx="4" />
              {[44, 52, 60, 68].map((y) => (
                <path key={y} d={`M${x + 1} ${y}q3 2 6 0`} fill="none" strokeOpacity="0.45" />
              ))}
            </g>
          ))}
        </g>
      );
    case "ponytail":
      return <path d="M66 26q16 0 13 22q-1 10-6 14q-2-14-10-22z" fill={color} {...outline} />;
    case "pigtails":
      return (
        <g fill={color} {...outline}>
          <path d="M28 34q-12 2-10 16q4-4 10-6z" />
          <path d="M72 34q12 2 10 16q-4-4-10-6z" />
        </g>
      );
    case "afro":
      return <circle cx="50" cy="38" r="28" fill={color} {...outline} />;
    case "locs":
      return (
        <g fill={color} {...outline}>
          {[25, 31, 63, 69].map((x) => (
            <rect key={x} x={x} y="30" width="6" height={x === 25 || x === 69 ? 36 : 40} rx="3" />
          ))}
        </g>
      );
    default:
      return null;
  }
}

/** Hair drawn over the top of the head. */
function HairFront({ hair, color }: { hair: string; color: string }) {
  const sheen = <path d="M38 24q8-4 16-3" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="2" fill="none" strokeLinecap="round" />;
  switch (hair) {
    case "short":
      return (
        <g>
          <path d="M28 42c0-14 10-22 22-22s22 8 22 22c-4-7-10-10-14-10q-4 4-12 3q-8 0-14 7z" fill={color} {...outline} />
          {sheen}
        </g>
      );
    case "fade":
      return (
        <g>
          {/* faded sides, then a fuller top */}
          <path d="M28.5 44c0-10 3-16 8-19h27c5 3 8 9 8 19c-2-3-4-5-6-6H35c-2 1-4 3-6.5 6z" fill={color} opacity="0.4" />
          <path d="M33 33c1-9 8-14 17-14s16 5 17 14c-5-3-11-4-17-4s-12 1-17 4z" fill={color} {...outline} />
          {sheen}
        </g>
      );
    case "waves":
      return (
        <g>
          <path d="M28 41c0-13 10-21 22-21s22 8 22 21c-6-5-13-7-22-7s-16 2-22 7z" fill={color} {...outline} />
          <path d="M34 30q4-3 8 0t8 0t8 0t8 0M32 35q4-3 8 0t8 0t8 0t8 0t4 0" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="1.3" fill="none" strokeLinecap="round" />
        </g>
      );
    case "cornrows":
      return (
        <g>
          <path d="M28 41c0-13 10-21 22-21s22 8 22 21c-6-5-13-7-22-7s-16 2-22 7z" fill={color} {...outline} />
          <path d="M38 34q-1-8 3-13M44 33q0-8 2-12M50 33v-12M56 33q0-8-2-12M62 34q1-8-3-13" stroke={tone(color, 0.45)} strokeWidth="1.4" strokeDasharray="2 1.6" fill="none" strokeLinecap="round" />
        </g>
      );
    case "spiky":
      return (
        <g>
          <path d="M28 41l2-10l-2-6l7 2l3-8l5 5l7-7l5 7l6-4l2 7l7-2l-2 7l3 9c-6-5-13-7-22-7s-16 2-22 7z" fill={color} {...outline} />
          {sheen}
        </g>
      );
    case "buzz":
      return <path d="M28.5 40c0-12 9.5-19.5 21.5-19.5s21.5 7.5 21.5 19.5c-6-4-13-6-21.5-6s-15.5 2-21.5 6z" fill={color} opacity="0.75" {...outline} strokeOpacity="0.4" />;
    case "curly":
      return (
        <g fill={color} {...outline}>
          {[30, 38, 46, 54, 62, 70].map((x) => (
            <circle key={x} cx={x} cy={x === 30 || x === 70 ? 34 : 25} r="8" />
          ))}
        </g>
      );
    case "locs":
      return (
        <g fill={color} {...outline}>
          <path d="M28 40c0-13 10-20 22-20s22 7 22 20c-6-4-13-6-22-6s-16 2-22 6z" />
          {[37, 44, 51, 58].map((x) => (
            <rect key={x} x={x} y="28" width="5.5" height="13" rx="2.75" />
          ))}
        </g>
      );
    case "puffs":
      return (
        <g fill={color} {...outline}>
          <circle cx="27" cy="25" r="10" />
          <circle cx="73" cy="25" r="10" />
          <path d="M29 39c2-11 10-17 21-17s19 6 21 17c-6-4-13-6-21-6s-15 2-21 6z" />
        </g>
      );
    case "afro":
      return <path d="M29 40c3-9 11-13 21-13s18 4 21 13c-6-3-13-4-21-4s-15 1-21 4z" fill={color} />;
    case "bun":
      return (
        <g fill={color} {...outline}>
          <circle cx="50" cy="17" r="9" />
          <path d="M28 41c1-13 10-20 22-20s21 7 22 20c-6-5-14-7-22-7s-16 2-22 7z" />
        </g>
      );
    case "long":
    case "bob":
    case "braids":
    case "ponytail":
    case "pigtails":
      return (
        <g>
          <path d="M28 41c1-13 10-20 22-20s21 7 22 20c-4-6-10-9-16-9q-6 5-14 4q-9 0-14 5z" fill={color} {...outline} />
          {sheen}
          {hair === "ponytail" && <circle cx="66" cy="27" r="3" fill="#E8735A" stroke="#FFFFFF" strokeWidth="1" />}
          {hair === "pigtails" && (
            <g fill="#E8735A" stroke="#FFFFFF" strokeWidth="1">
              <circle cx="28" cy="35" r="3" />
              <circle cx="72" cy="35" r="3" />
            </g>
          )}
        </g>
      );
    default:
      return null;
  }
}

/** A child's avatar drawn from preset parts, in the same style as the Charm Crew. */
export function Avatar({ avatar, size = 96, label }: { avatar: AvatarChoice; size?: number; label?: string }) {
  const { skin, hair, hairColor, outfit, accessory, look } = avatar;
  const lashes = look === "girl";
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={label ?? "Avatar"} className="shrink-0">
      <circle cx="50" cy="50" r="50" fill="#FBF6EA" />
      <HairBack hair={hair} color={hairColor} />
      {/* shirt with a collar */}
      <path d="M18 100c2-20 15-30 32-30s30 10 32 30z" fill={outfit} {...outline} />
      <path d={look === "boy" ? "M42 71l8 7l8-7" : "M41 72q9 8 18 0"} stroke={tone(outfit, 0.45)} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <rect x="44" y="58" width="12" height="13" rx="4" fill={skin} />
      {/* ears and head */}
      <ellipse cx="28" cy="47" rx="4" ry="5" fill={skin} {...outline} />
      <ellipse cx="72" cy="47" rx="4" ry="5" fill={skin} {...outline} />
      <circle cx="50" cy="44" r="22" fill={skin} {...outline} />
      <HairFront hair={hair} color={hairColor} />
      {/* eyebrows, eyes with highlights, blush and smile */}
      <path d="M38 38q4-2 8 0M54 38q4-2 8 0" stroke={tone(hairColor, -0.1)} strokeWidth="1.8" fill="none" strokeLinecap="round" />
      {[42, 58].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="46" rx="3.6" ry="4.2" fill="#1F2A44" />
          <circle cx={x + 1.2} cy="44.6" r="1.3" fill="#FFFFFF" />
          {lashes && <path d={`M${x + (x < 50 ? -3 : 3)} 43.5l${x < 50 ? -2 : 2} -1.5`} stroke={LINE} strokeWidth="1.2" strokeLinecap="round" />}
        </g>
      ))}
      <ellipse cx="35" cy="52" rx="4" ry="2.5" fill="#FF6F7D" opacity="0.3" />
      <ellipse cx="65" cy="52" rx="4" ry="2.5" fill="#FF6F7D" opacity="0.3" />
      <path d="M43 54q7 7 14 0z" fill="#6E2232" />
      <path d="M44.5 54.5h11q-1 2-2 2.5h-7q-1.5-.5-2-2.5z" fill="#FFFFFF" />
      {accessory === "glasses" && (
        <g stroke="#1F2A44" strokeWidth="1.8" fill="#FFFFFF" fillOpacity="0.15">
          <circle cx="42" cy="46" r="6.2" />
          <circle cx="58" cy="46" r="6.2" />
          <path d="M48.2 46h3.6" fill="none" />
        </g>
      )}
      {accessory === "bow" && (
        <g fill="#E8735A" {...outline}>
          <path d="M62 22l10-6v12zM62 22l-8-6v12z" />
          <circle cx="62" cy="22" r="2.5" />
        </g>
      )}
      {accessory === "cap" && (
        <g {...outline}>
          <path d="M27 36c2-13 12-19 23-19s21 6 23 19z" fill="#3D7DD8" />
          <path d="M70 35h15q1 4-3 4H70z" fill="#2F64B3" />
          <circle cx="50" cy="18" r="2" fill="#2F64B3" />
        </g>
      )}
      {accessory === "headband" && <path d="M29 34c5-8 13-12 21-12s16 4 21 12" stroke="#D9A441" strokeWidth="4" fill="none" strokeLinecap="round" />}
      {accessory === "headphones" && (
        <g {...outline}>
          <path d="M27 44c0-16 10-25 23-25s23 9 23 25" stroke="#1F2A44" strokeWidth="3.5" fill="none" />
          <rect x="22" y="40" width="9" height="13" rx="4" fill="#E8735A" />
          <rect x="69" y="40" width="9" height="13" rx="4" fill="#E8735A" />
        </g>
      )}
    </svg>
  );
}
