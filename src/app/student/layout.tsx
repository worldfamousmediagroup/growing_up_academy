import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { requireChild } from "@/lib/auth";
import { readAvatar } from "@/lib/avatars";

async function StudentShell({ children }: { children: React.ReactNode }) {
  const { child } = await requireChild();
  const division = child.division as unknown as { slug: string; name: string } | null;
  return (
    <div data-division={division?.slug ?? "junior"} className="min-h-dvh bg-[var(--stage-bg,#FBF6EA)]">
      <header className="bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2">
          <Link href="/student" className="flex min-h-11 items-center gap-3 rounded-full pr-4 font-display text-xl font-bold text-royal">
            <Avatar avatar={readAvatar(child.avatar)} size={48} label="Your avatar" />
            Hi, {child.nickname}!
          </Link>
          <nav aria-label="Student" className="flex gap-1">
            <Link href="/student" className="min-h-11 rounded-full px-4 py-2.5 font-bold text-navy hover:bg-royal/10">Campus</Link>
            <Link href="/student/achievements" className="min-h-11 rounded-full px-4 py-2.5 font-bold text-navy hover:bg-royal/10">Challenges</Link>
            <Link href="/student/trophies" className="min-h-11 rounded-full px-4 py-2.5 font-bold text-navy hover:bg-royal/10">Trophies</Link>
            <Link href="/student/grown-up" className="min-h-11 rounded-full px-4 py-2.5 text-sm text-ink-soft hover:bg-navy/5">Grown-ups</Link>
          </nav>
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
