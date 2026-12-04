import { Suspense } from "react";
import { requireChild } from "@/lib/auth";
import { readAvatar } from "@/lib/avatars";
import { ComfortBar } from "@/components/comfort-bar";
import { StudentShellView } from "@/components/gua/student-shell";
import { profileAttributes } from "@/lib/learning-profile";
import { getChildLearning, getStars } from "@/lib/student";

async function StudentShell({ children }: { children: React.ReactNode }) {
  const { token, child } = await requireChild();
  const division = child.division as unknown as { slug: string; name: string } | null;
  // The child's comfort and reading settings change every page below at once.
  const [{ profile }, { stars, familyDot }] = await Promise.all([getChildLearning(token), getStars(token)]);
  return (
    <StudentShellView
      rootAttributes={{ "data-division": division?.slug ?? "junior", ...profileAttributes(profile) }}
      nickname={child.nickname}
      avatar={readAvatar(child.avatar)}
      stars={stars}
      familyDot={familyDot}
      comfort={<ComfortBar compact mutedByProfile={profile.mute_all} stillByProfile={profile.reduced_motion} breakReminderMinutes={profile.break_reminder_minutes} />}
    >
      {children}
    </StudentShellView>
  );
}

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="gua gua-sky grid min-h-dvh place-items-center font-[family-name:var(--font-gua-display)] text-2xl font-bold text-gua-academy">Opening the academy…</div>}>
      <StudentShell>{children}</StudentShell>
    </Suspense>
  );
}
