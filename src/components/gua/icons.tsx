/**
 * Growing Up Academy illustrated icons, drawn in code with light, shade and a
 * glossy highlight so they read as soft 3D objects (the approved dashboard
 * style). They are decorative: the text beside them carries the meaning.
 * When painted icon art is approved it replaces these one by one through
 * `<Icon>` without any page changing.
 */
import type { ReactNode } from "react";

export type IconName =
  | "home"
  | "learning"
  | "star"
  | "trophy"
  | "family"
  | "settings"
  | "lotus"
  | "target"
  | "mountain"
  | "books"
  | "storybook"
  | "controller"
  | "wave"
  | "check"
  | "lock"
  | "play";

const OUT = "#0b2470";

/**
 * Shared gradients for every icon, rendered once in the root layout. The SVG is
 * zero-sized but not display:none, so browsers keep the gradients usable even
 * when an icon sits inside a hidden menu.
 */
export function IconDefs() {
  return (
    <svg
      width="0"
      height="0"
      aria-hidden="true"
      focusable="false"
      style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}
    >
      <defs>
        <linearGradient id="gi-blue" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#6fd3ff" />
          <stop offset="0.55" stopColor="#2aa6ef" />
          <stop offset="1" stopColor="#1468c8" />
        </linearGradient>
        <linearGradient id="gi-navy" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#3f7fe0" />
          <stop offset="1" stopColor="#163d9c" />
        </linearGradient>
        <linearGradient id="gi-gold" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff3a0" />
          <stop offset="0.45" stopColor="#ffd629" />
          <stop offset="1" stopColor="#f0a400" />
        </linearGradient>
        <linearGradient id="gi-red" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ff7a7a" />
          <stop offset="1" stopColor="#d92f3e" />
        </linearGradient>
        <linearGradient id="gi-pink" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ff9bc8" />
          <stop offset="1" stopColor="#e0468e" />
        </linearGradient>
        <linearGradient id="gi-purple" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#c79bff" />
          <stop offset="1" stopColor="#7a3fd6" />
        </linearGradient>
        <linearGradient id="gi-lav" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#efe6ff" />
          <stop offset="1" stopColor="#b69cf0" />
        </linearGradient>
        <linearGradient id="gi-green" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#7be27b" />
          <stop offset="1" stopColor="#1f9a3c" />
        </linearGradient>
        <linearGradient id="gi-page" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dbeefe" />
        </linearGradient>
        <linearGradient id="gi-skin" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ffe07a" />
          <stop offset="1" stopColor="#f5b400" />
        </linearGradient>
        <linearGradient id="gi-snow" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#cfe9ff" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const shine = (d: string) => <path d={d} fill="#fff" opacity="0.55" />;

const ART: Record<IconName, ReactNode> = {
  home: (
    <>
      <path
        d="M10 30 L32 10 L54 30"
        fill="none"
        stroke="url(#gi-navy)"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16 29 L32 15 L48 29 V52 a3 3 0 0 1 -3 3 H19 a3 3 0 0 1 -3 -3 Z"
        fill="url(#gi-blue)"
        stroke={OUT}
        strokeWidth="1.5"
        strokeOpacity="0.35"
      />
      <rect x="27" y="37" width="10" height="18" rx="3" fill="url(#gi-gold)" />
      {shine("M19 30 L32 18.5 L34 20 L21 31.5 Z")}
    </>
  ),
  learning: (
    <>
      <path
        d="M6 18 Q19 12 32 19 Q45 12 58 18 V50 Q45 44 32 51 Q19 44 6 50 Z"
        fill="url(#gi-blue)"
        stroke={OUT}
        strokeWidth="1.5"
        strokeOpacity="0.35"
      />
      <path d="M10 18 Q20 14 31 20 V47 Q20 41 10 45 Z" fill="url(#gi-page)" />
      <path d="M54 18 Q44 14 33 20 V47 Q44 41 54 45 Z" fill="url(#gi-page)" />
      <path
        d="M15 25 Q21 23 27 26 M15 31 Q21 29 27 32 M37 26 Q43 23 49 25 M37 32 Q43 29 49 31"
        stroke="#9cc7ee"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
    </>
  ),
  star: (
    <>
      <path
        d="M32 6 L39.6 21.8 L56.8 24.2 L44.3 36.3 L47.4 53.5 L32 45.3 L16.6 53.5 L19.7 36.3 L7.2 24.2 L24.4 21.8 Z"
        fill="url(#gi-gold)"
        stroke="#d48a00"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {shine("M32 12 L36.5 21.5 L30 24 Z")}
      <path
        d="M22 26 L29 25"
        stroke="#fff"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.6"
      />
    </>
  ),
  trophy: (
    <>
      <path
        d="M18 12 H46 V24 Q46 38 32 40 Q18 38 18 24 Z"
        fill="url(#gi-gold)"
        stroke="#d48a00"
        strokeWidth="2"
      />
      <path
        d="M18 16 H10 Q9 30 21 32 M46 16 H54 Q55 30 43 32"
        fill="none"
        stroke="#f0a400"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <rect x="28" y="39" width="8" height="8" fill="#f0a400" />
      <rect
        x="20"
        y="46"
        width="24"
        height="9"
        rx="3"
        fill="url(#gi-gold)"
        stroke="#d48a00"
        strokeWidth="2"
      />
      <path
        d="M32 18 l2.4 4.9 5.4 0.8 -3.9 3.8 0.9 5.4 -4.8 -2.6 -4.8 2.6 0.9 -5.4 -3.9 -3.8 5.4 -0.8 Z"
        fill="#fff"
        opacity="0.9"
      />
      {shine("M21 15 H25 V26 Q22 25 21 21 Z")}
    </>
  ),
  family: (
    <>
      <circle cx="20" cy="20" r="8" fill="url(#gi-blue)" />
      <circle cx="44" cy="20" r="8" fill="url(#gi-blue)" />
      <path
        d="M6 50 Q6 32 20 32 Q30 32 32 40 Q34 32 44 32 Q58 32 58 50 Z"
        fill="url(#gi-blue)"
        stroke={OUT}
        strokeWidth="1.5"
        strokeOpacity="0.3"
      />
      <circle cx="32" cy="32" r="6.5" fill="url(#gi-navy)" />
      <path d="M22 54 Q22 41 32 41 Q42 41 42 54 Z" fill="url(#gi-navy)" />
      {shine("M15 17 a6 6 0 0 1 6 -4 a3 3 0 0 0 -6 4 Z")}
      {shine("M39 17 a6 6 0 0 1 6 -4 a3 3 0 0 0 -6 4 Z")}
    </>
  ),
  settings: (
    <>
      <path
        d="M27 6 h10 l1.6 7 a20 20 0 0 1 5.2 3 l6.8 -2.3 5 8.6 -5.4 4.8 a20 20 0 0 1 0 6 l5.4 4.8 -5 8.6 -6.8 -2.3 a20 20 0 0 1 -5.2 3 L37 58 H27 l-1.6 -7 a20 20 0 0 1 -5.2 -3 l-6.8 2.3 -5 -8.6 5.4 -4.8 a20 20 0 0 1 0 -6 l-5.4 -4.8 5 -8.6 6.8 2.3 a20 20 0 0 1 5.2 -3 Z"
        fill="url(#gi-blue)"
        stroke={OUT}
        strokeWidth="1.5"
        strokeOpacity="0.35"
      />
      <circle
        cx="32"
        cy="32"
        r="9"
        fill="#e9f6ff"
        stroke="#1468c8"
        strokeWidth="3"
      />
      {shine("M24 11 h6 l-1 5 a18 18 0 0 0 -6 3 Z")}
    </>
  ),
  lotus: (
    <>
      <path
        d="M32 12 Q42 24 32 44 Q22 24 32 12 Z"
        fill="url(#gi-lav)"
        stroke="#7a5bd0"
        strokeWidth="2"
      />
      <path
        d="M32 44 Q16 40 12 22 Q26 24 32 44 Z"
        fill="url(#gi-lav)"
        stroke="#7a5bd0"
        strokeWidth="2"
      />
      <path
        d="M32 44 Q48 40 52 22 Q38 24 32 44 Z"
        fill="url(#gi-lav)"
        stroke="#7a5bd0"
        strokeWidth="2"
      />
      <path
        d="M8 44 Q32 54 56 44"
        fill="none"
        stroke="#7a5bd0"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </>
  ),
  target: (
    <>
      <circle cx="30" cy="34" r="22" fill="url(#gi-red)" />
      <circle cx="30" cy="34" r="16" fill="#fff" />
      <circle cx="30" cy="34" r="10.5" fill="url(#gi-red)" />
      <circle cx="30" cy="34" r="5" fill="#fff" />
      <path
        d="M30 34 L52 12"
        stroke="url(#gi-navy)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M50 6 L58 8 L56 14 L50 12 Z" fill="url(#gi-gold)" />
      {shine("M14 26 a18 18 0 0 1 10 -9 a4 4 0 0 0 -10 9 Z")}
    </>
  ),
  mountain: (
    <>
      <path
        d="M4 54 L26 18 L36 32 L42 24 L60 54 Z"
        fill="url(#gi-blue)"
        stroke={OUT}
        strokeWidth="1.5"
        strokeOpacity="0.35"
        strokeLinejoin="round"
      />
      <path d="M26 18 L33 29 L29 27 L25 31 L21 26 Z" fill="url(#gi-snow)" />
      <path d="M26 18 V6" stroke={OUT} strokeWidth="2" />
      <path d="M26 6 L36 9 L26 13 Z" fill="url(#gi-red)" />
    </>
  ),
  books: (
    <>
      <rect
        x="10"
        y="40"
        width="44"
        height="12"
        rx="3"
        fill="url(#gi-purple)"
        stroke={OUT}
        strokeWidth="1.2"
        strokeOpacity="0.3"
      />
      <rect
        x="13"
        y="42.5"
        width="38"
        height="3"
        rx="1.5"
        fill="#fff"
        opacity="0.8"
      />
      <rect
        x="8"
        y="27"
        width="46"
        height="13"
        rx="3"
        fill="url(#gi-pink)"
        stroke={OUT}
        strokeWidth="1.2"
        strokeOpacity="0.3"
      />
      <rect
        x="11"
        y="30"
        width="40"
        height="3"
        rx="1.5"
        fill="#fff"
        opacity="0.8"
      />
      <rect
        x="12"
        y="13"
        width="42"
        height="14"
        rx="3"
        fill="url(#gi-blue)"
        stroke={OUT}
        strokeWidth="1.2"
        strokeOpacity="0.3"
        transform="rotate(-4 33 20)"
      />
      <rect
        x="15"
        y="16"
        width="36"
        height="3"
        rx="1.5"
        fill="#fff"
        opacity="0.8"
        transform="rotate(-4 33 20)"
      />
    </>
  ),
  storybook: (
    <>
      <path
        d="M4 22 Q18 15 32 23 Q46 15 60 22 V54 Q46 47 32 55 Q18 47 4 54 Z"
        fill="url(#gi-navy)"
      />
      <path d="M8 21 Q19 16 31 23 V51 Q19 45 8 49 Z" fill="url(#gi-page)" />
      <path d="M56 21 Q45 16 33 23 V51 Q45 45 56 49 Z" fill="url(#gi-page)" />
      <path
        d="M48 4 l2.2 5.4 5.4 2.2 -5.4 2.2 -2.2 5.4 -2.2 -5.4 -5.4 -2.2 5.4 -2.2 Z"
        fill="url(#gi-gold)"
      />
      <path
        d="M57 15 l1.2 2.8 2.8 1.2 -2.8 1.2 -1.2 2.8 -1.2 -2.8 -2.8 -1.2 2.8 -1.2 Z"
        fill="url(#gi-gold)"
      />
    </>
  ),
  controller: (
    <>
      <path
        d="M14 20 H50 Q60 20 61 34 Q62 50 53 51 Q47 52 42 44 H22 Q17 52 11 51 Q2 50 3 34 Q4 20 14 20 Z"
        fill="url(#gi-blue)"
        stroke={OUT}
        strokeWidth="1.5"
        strokeOpacity="0.35"
      />
      <path
        d="M15 28 v12 M9 34 h12"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="46" cy="30" r="3.5" fill="url(#gi-gold)" />
      <circle cx="52" cy="36" r="3.5" fill="url(#gi-green)" />
      <circle cx="40" cy="36" r="3.5" fill="url(#gi-red)" />
      <circle cx="46" cy="42" r="3.5" fill="#fff" />
      {shine("M14 22 H34 Q24 24 12 28 Z")}
    </>
  ),
  wave: (
    <>
      <path
        d="M20 54 Q8 44 12 32 L16 22 Q18 18 21 20 L22 30 L24 12 Q26 8 29 10 L30 28 L33 8 Q36 5 38 8 L37 28 L42 12 Q45 9 47 12 L43 34 Q50 28 54 31 Q56 34 52 38 Q44 48 38 54 Q30 60 20 54 Z"
        fill="url(#gi-skin)"
        stroke="#d48a00"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M6 18 Q4 12 8 8 M54 16 Q58 12 56 6"
        stroke="#f0a400"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
    </>
  ),
  check: (
    <>
      <circle
        cx="32"
        cy="32"
        r="26"
        fill="url(#gi-green)"
        stroke="#167a2e"
        strokeWidth="2"
      />
      <path
        d="M19 33 L28 42 L46 22"
        fill="none"
        stroke="#fff"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {shine("M14 26 a20 20 0 0 1 12 -14 a5 5 0 0 0 -12 14 Z")}
    </>
  ),
  lock: (
    <>
      <path
        d="M20 28 V20 a12 12 0 0 1 24 0 V28"
        fill="none"
        stroke="#7a8db5"
        strokeWidth="6"
      />
      <rect
        x="14"
        y="27"
        width="36"
        height="28"
        rx="7"
        fill="url(#gi-gold)"
        stroke="#d48a00"
        strokeWidth="2"
      />
      <circle cx="32" cy="40" r="4" fill="#8a5c00" />
    </>
  ),
  play: (
    <path
      d="M20 12 L52 32 L20 52 Z"
      fill="url(#gi-navy)"
      stroke={OUT}
      strokeWidth="2"
      strokeLinejoin="round"
    />
  ),
};

/** Icons with approved painted art (public/art/icons, made from the approved Crew style). The rest stay drawn. */
const PAINTED: Partial<Record<IconName, true>> = {
  home: true, learning: true, star: true, trophy: true, family: true, settings: true,
  lotus: true, books: true, storybook: true, controller: true, target: true,
};

export function Icon({
  name,
  size = 40,
  className = "",
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  if (PAINTED[name]) {
    return (
      // Decorative: every icon sits next to words that say the same thing.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/art/icons/${name}.webp`}
        width={size}
        height={size}
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        className={`shrink-0 select-none object-contain drop-shadow-[0_3px_2px_rgba(16,45,128,0.18)] ${className}`}
      />
    );
  }
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={`shrink-0 drop-shadow-[0_3px_2px_rgba(16,45,128,0.18)] ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      {ART[name]}
    </svg>
  );
}
