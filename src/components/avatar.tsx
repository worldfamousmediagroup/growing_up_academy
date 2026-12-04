import type { AvatarChoice } from "@/lib/avatars";

/** Simple placeholder avatar drawn from preset parts. */
export function Avatar({ avatar, size = 96, label }: { avatar: AvatarChoice; size?: number; label?: string }) {
  const { skin, hair, hairColor, outfit, accessory } = avatar;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={label ?? "Avatar"} className="shrink-0">
      <circle cx="50" cy="50" r="50" fill="#FBF6EA" />
      <path d="M18 100c2-20 15-30 32-30s30 10 32 30z" fill={outfit} />
      {hair === "long" && <path d="M24 46c0-20 12-30 26-30s26 10 26 30v28H24z" fill={hairColor} />}
      {hair === "braids" && (
        <>
          <rect x="22" y="40" width="9" height="34" rx="4.5" fill={hairColor} />
          <rect x="69" y="40" width="9" height="34" rx="4.5" fill={hairColor} />
        </>
      )}
      <rect x="44" y="58" width="12" height="12" fill={skin} />
      <circle cx="50" cy="44" r="22" fill={skin} />
      {hair === "short" && <path d="M28 42c0-14 10-22 22-22s22 8 22 22c-6-6-14-9-22-9s-16 3-22 9z" fill={hairColor} />}
      {hair === "curly" && (
        <g fill={hairColor}>
          {[30, 38, 46, 54, 62, 70].map((x) => (
            <circle key={x} cx={x} cy={x === 30 || x === 70 ? 36 : 26} r="8" />
          ))}
        </g>
      )}
      {(hair === "long" || hair === "braids") && <path d="M28 40c2-13 11-20 22-20s20 7 22 20c-8-5-15-7-22-7s-14 2-22 7z" fill={hairColor} />}
      {hair === "puffs" && (
        <g fill={hairColor}>
          <circle cx="28" cy="26" r="10" />
          <circle cx="72" cy="26" r="10" />
          <path d="M30 38c2-10 10-16 20-16s18 6 20 16c-6-4-13-6-20-6s-14 2-20 6z" />
        </g>
      )}
      <circle cx="42" cy="46" r="2.6" fill="#1F2A44" />
      <circle cx="58" cy="46" r="2.6" fill="#1F2A44" />
      <path d="M43 54q7 6 14 0" stroke="#1F2A44" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      {accessory === "glasses" && (
        <g stroke="#1F2A44" strokeWidth="2" fill="none">
          <circle cx="42" cy="46" r="6" />
          <circle cx="58" cy="46" r="6" />
          <path d="M48 46h4" />
        </g>
      )}
      {accessory === "bow" && <path d="M62 22l10-6v12zM62 22l-8-6v12z" fill="#E8735A" />}
      {accessory === "cap" && <path d="M27 34c2-12 12-18 23-18s21 6 23 18zM70 33h14v4H70z" fill="#4B2A7B" />}
      {accessory === "headband" && <path d="M29 34c5-8 13-12 21-12s16 4 21 12" stroke="#D9A441" strokeWidth="4" fill="none" />}
    </svg>
  );
}
