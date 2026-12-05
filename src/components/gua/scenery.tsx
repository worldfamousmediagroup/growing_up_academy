/**
 * Scenery for the student world: the academy building on its hill, clouds,
 * trees and the flower meadow along the bottom. Drawn in code as the stand-in
 * for the painted environment art (see design/documentation/ASSET_INVENTORY.md);
 * each piece is one component so a painted image can replace it in one place.
 * All scenery is decorative and disappears with "simple backgrounds".
 */

function Cloud({ x, y, s = 1, className = "" }: { x: number; y: number; s?: number; className?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} className={className}>
      <g fill="#fff">
        <ellipse cx="0" cy="8" rx="62" ry="20" />
        <circle cx="-26" cy="0" r="22" />
        <circle cx="6" cy="-12" r="30" />
        <circle cx="36" cy="-2" r="22" />
      </g>
      <ellipse cx="0" cy="18" rx="58" ry="8" fill="#d9efff" opacity="0.8" />
    </g>
  );
}

function Tree({ x, y, s = 1, tone = 0 }: { x: number; y: number; s?: number; tone?: number }) {
  const greens = [["#8be06a", "#3fa53a"], ["#a5e870", "#52b443"], ["#7ad46a", "#2f9a3a"]][tone % 3];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-6" y="0" width="12" height="38" rx="5" fill="#9a6a3f" />
      <circle cx="-22" cy="-10" r="26" fill={greens[1]} />
      <circle cx="22" cy="-12" r="26" fill={greens[1]} />
      <circle cx="0" cy="-30" r="32" fill={greens[0]} />
      <circle cx="-16" cy="-8" r="20" fill={greens[0]} />
      <circle cx="18" cy="-10" r="20" fill={greens[0]} />
      <circle cx="-10" cy="-40" r="10" fill="#fff" opacity="0.25" />
    </g>
  );
}

function Flower({ x, y, c, s = 1 }: { x: number; y: number; c: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0 V22" stroke="#3f9a35" strokeWidth="3" />
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy="-8" rx="5.5" ry="8.5" fill={c} transform={`rotate(${a})`} />
      ))}
      <circle r="5" fill="#ffd629" />
    </g>
  );
}

/** The academy: cream walls, a blue roof, a golden dome with a smiling sun, columns and a sign. */
function Academy({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  const win = (wx: number, wy: number) => (
    <g key={`${wx}-${wy}`}>
      <rect x={wx} y={wy} width="22" height="30" rx="11" fill="#5fb6f2" stroke="#fff" strokeWidth="3" />
      <path d={`M${wx + 11} ${wy + 2} V${wy + 30} M${wx} ${wy + 16} H${wx + 22}`} stroke="#fff" strokeWidth="2" />
      <path d={`M${wx + 4} ${wy + 12} l6 -6`} stroke="#fff" strokeWidth="2.5" opacity="0.8" strokeLinecap="round" />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <defs>
        <linearGradient id="ac-wall" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fffaf0" /><stop offset="1" stopColor="#f6e3b8" /></linearGradient>
        <linearGradient id="ac-roof" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#4f97ec" /><stop offset="1" stopColor="#1f57c2" /></linearGradient>
        <linearGradient id="ac-dome" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#f3b400" /><stop offset="0.45" stopColor="#ffe56a" /><stop offset="1" stopColor="#e9a400" /></linearGradient>
        <radialGradient id="ac-sun"><stop offset="0" stopColor="#fff7b0" /><stop offset="1" stopColor="#ffcf1f" /></radialGradient>
      </defs>
      {/* wings */}
      <rect x="-250" y="-10" width="500" height="150" rx="10" fill="url(#ac-wall)" stroke="#e2c98f" strokeWidth="3" />
      <path d="M-268 -6 L-200 -52 H200 L268 -6 Z" fill="url(#ac-roof)" stroke="#173f9c" strokeWidth="3" strokeLinejoin="round" />
      {[-228, -190, -152, 130, 168, 206].map((wx) => win(wx, 20))}
      {[-228, -190, -152, 130, 168, 206].map((wx) => win(wx, 80))}
      {/* center hall */}
      <rect x="-110" y="-70" width="220" height="210" rx="8" fill="url(#ac-wall)" stroke="#e2c98f" strokeWidth="3" />
      <path d="M-124 -64 L0 -128 L124 -64 Z" fill="url(#ac-roof)" stroke="#173f9c" strokeWidth="3" strokeLinejoin="round" />
      {/* dome */}
      <rect x="-56" y="-150" width="112" height="36" rx="6" fill="url(#ac-wall)" stroke="#e2c98f" strokeWidth="3" />
      <path d="M-62 -148 Q-62 -222 0 -226 Q62 -222 62 -148 Z" fill="url(#ac-dome)" stroke="#d08f00" strokeWidth="3" />
      <path d="M-40 -160 Q-38 -205 -6 -214" stroke="#fff" strokeWidth="6" opacity="0.5" fill="none" strokeLinecap="round" />
      <path d="M0 -226 V-262" stroke="#173f9c" strokeWidth="4" />
      <path d="M2 -262 L34 -252 L2 -242 Z" fill="#ffd629" stroke="#d08f00" strokeWidth="2" />
      <circle cx="0" cy="-178" r="22" fill="url(#ac-sun)" stroke="#e6a600" strokeWidth="2" />
      <circle cx="-7" cy="-181" r="2.6" fill="#5a3a00" /><circle cx="7" cy="-181" r="2.6" fill="#5a3a00" />
      <path d="M-8 -172 Q0 -165 8 -172" stroke="#5a3a00" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      {/* sign */}
      <rect x="-80" y="-52" width="160" height="44" rx="12" fill="#1f57c2" stroke="#ffd629" strokeWidth="4" />
      <text x="0" y="-34" textAnchor="middle" fontFamily="Fredoka Variable, sans-serif" fontWeight="700" fontSize="15" fill="#fff">GROWING UP</text>
      <text x="0" y="-16" textAnchor="middle" fontFamily="Fredoka Variable, sans-serif" fontWeight="700" fontSize="14" fill="#ffd629">ACADEMY</text>
      {/* columns and door */}
      {[-92, -60, 60, 92].map((cx) => (
        <rect key={cx} x={cx - 7} y="0" width="14" height="138" rx="4" fill="#fffdf6" stroke="#e2c98f" strokeWidth="2" />
      ))}
      <path d="M-30 140 V40 Q-30 14 0 14 Q30 14 30 40 V140 Z" fill="#4aa3ee" stroke="#fff" strokeWidth="4" />
      <path d="M0 16 V140" stroke="#fff" strokeWidth="3" />
      {/* banners */}
      {[-140, 140].map((bx) => (
        <g key={bx}>
          <rect x={bx - 9} y="0" width="18" height="46" fill="#1f57c2" />
          <path d={`M${bx - 9} 46 L${bx} 38 L${bx + 9} 46`} fill="url(#ac-wall)" />
          <path d={`M${bx} 12 l3 6 6 1 -4.5 4 1 6 -5.5 -3 -5.5 3 1 -6 -4.5 -4 6 -1 Z`} fill="#ffd629" />
        </g>
      ))}
      {/* steps */}
      <rect x="-70" y="138" width="140" height="10" rx="3" fill="#efe3c7" />
      <rect x="-90" y="148" width="180" height="10" rx="3" fill="#e6d6b2" />
    </g>
  );
}

/** The dashboard's sky: clouds, the academy on its hill, trees and flower beds. Sits behind the greeting. */
export function AcademySky({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 70 1400 290" preserveAspectRatio="xMidYMid slice" className={`gua-scenery pointer-events-none ${className}`} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="sky-hill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#9fe06e" /><stop offset="1" stopColor="#6cc04a" /></linearGradient>
      </defs>
      <Cloud x={430} y={175} s={0.55} className="gua-cloud" />
      <Cloud x={1130} y={160} s={0.5} className="gua-cloud" />
      <path d="M440 420 Q620 318 820 326 Q1080 314 1400 350 V420 Z" fill="url(#sky-hill)" />
      <Tree x={560} y={340} s={0.9} />
      <Tree x={1050} y={330} s={1.05} tone={1} />
      <Tree x={1170} y={345} s={0.85} tone={2} />
      <Tree x={1300} y={330} s={1.1} />
      <Academy x={800} y={258} s={0.6} />
      <Tree x={640} y={372} s={0.65} tone={2} />
      <Tree x={960} y={372} s={0.65} tone={1} />
      {[[690, 404, "#ff8fc0"], [715, 410, "#fff"], [740, 404, "#ffd629"], [860, 404, "#ff8fc0"], [885, 410, "#fff"], [910, 404, "#ff7a7a"]].map(([fx, fy, c], i) => (
        <Flower key={i} x={fx as number} y={fy as number} c={c as string} s={0.7} />
      ))}
    </svg>
  );
}

/** Grass and flowers along the bottom corners of the student world. */
export function Meadow({ className = "" }: { className?: string }) {
  const left: [number, number, string, number][] = [[40, 120, "#ffd629", 1.6], [95, 140, "#ff8fc0", 1.1], [150, 130, "#fff", 1], [25, 150, "#7fc8ff", 1], [200, 150, "#ffd629", 0.8]];
  const right: [number, number, string, number][] = [[1360, 110, "#ff8fc0", 1.5], [1300, 140, "#fff", 1.1], [1240, 135, "#ffd629", 1], [1385, 150, "#7fc8ff", 0.9], [1200, 152, "#ff8fc0", 0.8]];
  return (
    <svg viewBox="0 0 1440 170" preserveAspectRatio="xMidYMax slice" className={`gua-scenery pointer-events-none ${className}`} aria-hidden="true" focusable="false">
      <path d="M0 110 Q240 60 520 112 Q720 140 920 112 Q1200 60 1440 104 V170 H0 Z" fill="#8fd862" />
      <path d="M0 140 Q360 112 720 138 Q1080 160 1440 128 V170 H0 Z" fill="#6cc04a" />
      {[...left, ...right].map(([x, y, c, s], i) => (
        <Flower key={i} x={x} y={y} c={c} s={s} />
      ))}
    </svg>
  );
}

/** A warm dining room with a set table: the stand-in picture for table-manners lessons. */
export function DiningScene({ children }: { children?: React.ReactNode }) {
  return (
    <div className="relative size-full overflow-hidden">
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="dn-wall" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fff3d6" /><stop offset="1" stopColor="#f7ddb0" /></linearGradient>
          <linearGradient id="dn-table" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#e9a35a" /><stop offset="1" stopColor="#b86e2f" /></linearGradient>
        </defs>
        <rect width="400" height="300" fill="url(#dn-wall)" />
        <rect x="250" y="30" width="120" height="120" rx="8" fill="#9fdcff" stroke="#fff" strokeWidth="8" />
        <path d="M310 34 V146 M254 90 H366" stroke="#fff" strokeWidth="5" />
        <path d="M262 100 Q290 70 320 98 Q345 76 362 96 V146 H262 Z" fill="#8cd86a" opacity="0.8" />
        <rect x="30" y="40" width="60" height="70" rx="6" fill="#ffd629" opacity="0.35" />
        <rect x="0" y="215" width="400" height="85" fill="url(#dn-table)" />
        <rect x="0" y="210" width="400" height="12" fill="#f4bb76" />
        <ellipse cx="300" cy="238" rx="52" ry="14" fill="#fff" stroke="#dfe8f2" strokeWidth="3" />
        <ellipse cx="300" cy="236" rx="34" ry="8" fill="#f4f8fc" />
        <ellipse cx="380" cy="248" rx="40" ry="11" fill="#fff" stroke="#dfe8f2" strokeWidth="3" />
        <path d="M232 228 v28 M226 228 v10 q6 6 12 0 v-10" stroke="#c9d3de" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M366 222 v32" stroke="#c9d3de" strokeWidth="4" strokeLinecap="round" />
      </svg>
      {children}
    </div>
  );
}

/** Soft fade on the left and top edges so the painting melts into the page sky. */
const SKY_FADE: React.CSSProperties = {
  maskImage: "linear-gradient(to right, transparent 0%, black 30%), linear-gradient(to bottom, transparent 0%, black 22%)",
  maskComposite: "intersect",
  WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 30%), linear-gradient(to bottom, transparent 0%, black 22%)",
  WebkitMaskComposite: "source-in",
};

/** Painted academy on its hill (approved art, December 2026). Anchored bottom right and faded in from the left so it sits on any sky. */
export function PaintedAcademySky({ className = "" }: { className?: string }) {
  return (
    <div className={`gua-scenery pointer-events-none overflow-hidden ${className}`} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/art/scenes/sky-academy.webp"
        alt=""
        decoding="async"
        className="absolute bottom-0 right-0 h-full w-auto max-w-none select-none"
        style={SKY_FADE}
      />
    </div>
  );
}

/** Painted grass and flowers along the bottom of the student world. */
export function PaintedMeadow({ className = "" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/art/scenes/meadow.webp"
      alt=""
      aria-hidden="true"
      decoding="async"
      className={`gua-scenery pointer-events-none select-none object-cover object-bottom ${className}`}
    />
  );
}

/** Painted dining room with Jordan at the set table: the Charm School lesson picture. */
export function PaintedDiningScene() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/art/scenes/jordan-dinner-table.webp" alt="" aria-hidden="true" decoding="async" className="size-full object-cover object-[60%_35%]" />
  );
}
