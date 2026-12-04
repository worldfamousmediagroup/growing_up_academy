import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { requireChild } from "@/lib/auth";
import { readAvatar } from "@/lib/avatars";
import { ComfortBar } from "@/components/comfort-bar";
import { profileAttributes } from "@/lib/learning-profile";
import { getChildLearning } from "@/lib/student";

async function StudentShell({ children }: { children: React.ReactNode }) {
  const { token, child } = await requireChild();
  const division = child.division as unknown as { slug: string; name: string } | null;
  // The child's comfort and reading settings change every page below at once.
  const { profile } = await getChildLearning(token);
  return (
    <div data-student-root data-division={division?.slug ?? "junior"} {...profileAttributes(profile)} className="kid-zone kid-sky min-h-dvh">
      <header className="px-3 pt-3">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 rounded-[2rem] border-4 border-white bg-white/90 px-3 py-2 shadow-card backdrop-blur">
          <Link href="/student" className="kid-font flex min-h-11 items-center gap-3 rounded-full pr-4 text-2xl font-semibold text-royal">
            <span className="rounded-full bg-sun/40 p-1"><Avatar avatar={readAvatar(child.avatar)} size={52} label="Your avatar" /></span>
            Hi, {child.nickname}!
          </Link>
          <nav aria-label="Student" className="flex flex-wrap gap-2">
            {[
              ["/student", "🗺️", "Campus", "bg-sky/20 hover:bg-sky/35"],
              ["/student/achievements", "🎯", "Challenges", "bg-coral/20 hover:bg-coral/35"],
              ["/student/trophies", "🏆", "Trophies", "bg-sun/30 hover:bg-sun/50"],
            ].map(([href, icon, label, tone]) => (
              <Link key={href} href={href} className={`kid-font flex min-h-12 items-center gap-2 rounded-full px-4 text-lg font-semibold text-navy transition hover:-translate-y-0.5 ${tone}`}>
                <span aria-hidden="true" className="text-2xl">{icon}</span>{label}
              </Link>
            ))}
            <Link href="/student/grown-up" className="flex min-h-12 items-center rounded-full px-4 text-sm font-bold text-ink-soft hover:bg-navy/5">Grown-ups</Link>
          </nav>
        </div>
        <div className="mx-auto mt-2 flex max-w-6xl justify-end">
          <ComfortBar mutedByProfile={profile.mute_all} stillByProfile={profile.reduced_motion} breakReminderMinutes={profile.break_reminder_minutes} />
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center bg-ivory font-display text-2xl text-royal">Opening the academy…</div>}>
      <StudentShell>{children}</StudentShell>
    </Suspense>
  );
}
