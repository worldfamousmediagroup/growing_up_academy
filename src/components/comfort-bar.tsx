"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { stopVoiceClip } from "@/lib/voices";

type Props = {
  /** The profile's own settings, so a child's quick change can be undone back to them. */
  mutedByProfile: boolean;
  stillByProfile: boolean;
  breakReminderMinutes: number | null;
  /** Redesigned shell: round icon buttons only, because the Calm Corner button is always on screen. */
  compact?: boolean;
};

const KEY = "gua-comfort";

/**
 * Comfort controls that a child can always use, on every screen, in the same
 * place: Take a Break, sound off, and stop the moving pictures. Quick changes
 * last for this visit only; the saved settings stay with the grown-up.
 */
export function ComfortBar({ mutedByProfile, stillByProfile, breakReminderMinutes, compact = false }: Props) {
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement>(null);
  const [muted, setMuted] = useState(mutedByProfile);
  const [still, setStill] = useState(stillByProfile);
  const [remind, setRemind] = useState(false);

  // Restore this visit's quick changes.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as { muted?: boolean; still?: boolean };
      if (typeof saved.muted === "boolean" || typeof saved.still === "boolean") {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- reading this visit's saved choice once, after hydration
        setMuted(!!saved.muted || mutedByProfile);
        setStill(!!saved.still || stillByProfile);
      }
    } catch {
      /* nothing saved */
    }
  }, [mutedByProfile, stillByProfile]);

  // Apply them to the student area.
  useEffect(() => {
    const root = ref.current?.closest<HTMLElement>("[data-student-root]");
    if (!root) return;
    if (muted) root.setAttribute("data-sound", "off");
    else root.removeAttribute("data-sound");
    if (still) root.setAttribute("data-motion", "reduced");
    else root.removeAttribute("data-motion");
    if (muted) stopVoiceClip();
    if (muted && typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ muted, still }));
    } catch {
      /* private browsing */
    }
  }, [muted, still]);

  // A gentle, optional break reminder. It never interrupts: it is a small note that can be dismissed.
  useEffect(() => {
    if (!breakReminderMinutes || pathname.startsWith("/student/calm")) return;
    const id = window.setTimeout(() => setRemind(true), breakReminderMinutes * 60_000);
    return () => window.clearTimeout(id);
  }, [breakReminderMinutes, pathname]);

  const onCalm = pathname.startsWith("/student/calm");
  const back = encodeURIComponent(pathname);
  if (compact) {
    const round = "grid size-12 place-items-center rounded-full border-[3px] text-xl shadow-[0_3px_0_rgb(135_215_250/0.7)] transition hover:-translate-y-0.5";
    const on = "border-gua-academy bg-gua-academy text-white";
    const off = "border-gua-baby/80 bg-white text-gua-academy";
    return (
      <div ref={ref} className="relative flex items-center gap-2" role="group" aria-label="Comfort controls">
        <button type="button" aria-pressed={muted} aria-label={muted ? "Sound is off" : "Sound off"} title={muted ? "Sound is off" : "Turn sound off"} onClick={() => setMuted((m) => !m)} className={`${round} ${muted ? on : off}`}>
          <span aria-hidden="true">{muted ? "🔇" : "🔊"}</span>
        </button>
        <button type="button" aria-pressed={still} aria-label={still ? "Pictures are still" : "Stop moving"} title={still ? "Pictures are still" : "Stop the moving pictures"} onClick={() => setStill((s) => !s)} className={`${round} ${still ? on : off}`}>
          <span aria-hidden="true">{still ? "⏸️" : "✋"}</span>
        </button>
        {remind && (
          <p role="status" className="gua-card absolute right-0 top-14 z-30 flex w-72 flex-wrap items-center gap-3 px-4 py-3">
            Would you like a little break?
            <Link href={`/student/calm?from=${back}`} className="font-extrabold text-gua-link underline">Yes, please</Link>
            <button type="button" onClick={() => setRemind(false)} className="font-extrabold underline">Not now</button>
          </p>
        )}
      </div>
    );
  }
  const pill = "kid-font flex min-h-12 items-center gap-2 rounded-full px-4 text-base font-semibold transition";
  return (
    <div ref={ref} className="flex flex-wrap items-center gap-2" role="group" aria-label="Comfort controls">
      {!onCalm && (
        <Link href={`/student/calm?from=${back}`} className={`${pill} bg-leaf/25 text-navy hover:bg-leaf/40`}>
          <span aria-hidden="true" className="text-xl">🌿</span>Take a break
        </Link>
      )}
      <button type="button" aria-pressed={muted} onClick={() => setMuted((m) => !m)} className={`${pill} ${muted ? "bg-navy text-white" : "bg-sky/15 text-navy hover:bg-sky/30"}`}>
        <span aria-hidden="true" className="text-xl">{muted ? "🔇" : "🔊"}</span>{muted ? "Sound is off" : "Sound off"}
      </button>
      <button type="button" aria-pressed={still} onClick={() => setStill((s) => !s)} className={`${pill} ${still ? "bg-navy text-white" : "bg-sky/15 text-navy hover:bg-sky/30"}`}>
        <span aria-hidden="true" className="text-xl">{still ? "⏸️" : "✋"}</span>{still ? "Pictures are still" : "Stop moving"}
      </button>
      {remind && (
        <p role="status" className="flex w-full flex-wrap items-center gap-3 rounded-2xl bg-sun/25 px-4 py-2 text-navy">
          Would you like a little break?
          <Link href={`/student/calm?from=${back}`} className="font-bold underline">Yes, please</Link>
          <button type="button" onClick={() => setRemind(false)} className="font-bold underline">Not now</button>
        </p>
      )}
    </div>
  );
}
