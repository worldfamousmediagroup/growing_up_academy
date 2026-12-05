import Link from "next/link";
import { SampleLabel } from "@/components/ui";
import { requireChild } from "@/lib/auth";
import { getEveryAbility } from "@/lib/student";
import { createPublicClient } from "@/lib/supabase/server";
import { PageTitle } from "@/components/gua/ui";
import { Icon } from "@/components/gua/icons";

export const metadata = { title: "My social stories" };

/** Picture stories to read before something new. A grown-up's picks come first. */
export default async function StoriesPage() {
  const { token, child } = await requireChild();
  const [programs, { data: picks }] = await Promise.all([getEveryAbility(child.premium), createPublicClient().rpc("child_story_picks", { token })]);
  const picked = new Map(((picks ?? []) as { lesson_id: string; note: string | null }[]).map((p) => [p.lesson_id, p.note]));
  const stories = programs.flatMap((p) => p.courses.flatMap((c) => c.lessons.filter((l) => l.kind === "story")));
  const sorted = [...stories.filter((s) => picked.has(s.id)), ...stories.filter((s) => !picked.has(s.id))];
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/student" className="gua-btn gua-btn-white gua-btn-sm">← Back home</Link>
      <PageTitle icon="storybook" title="My social stories" />
      <p className="text-lg">Picture stories about new places and new people. You can read them as many times as you like.</p>
      <SampleLabel>Draft stories</SampleLabel>
      <ul className="grid gap-4 sm:grid-cols-2">
        {sorted.map((s) => (
          <li key={s.id}>
            {s.open ? (
              <Link href={`/student/lesson/${s.id}`} className={`block min-h-28 rounded-3xl bg-white p-5 shadow-card ring-4 ${picked.has(s.id) ? "ring-sun" : "ring-transparent"} hover:ring-royal/40`}>
                {picked.has(s.id) && <span className="mb-1 inline-block rounded-full bg-sun px-3 py-0.5 text-sm font-bold text-navy">Picked for you{picked.get(s.id) ? `: ${picked.get(s.id)}` : ""}</span>}
                <span className="block font-display text-2xl text-navy">{s.title}</span>
                <span className="text-ink-soft">{s.summary}</span>
              </Link>
            ) : (
              <div className="min-h-28 rounded-3xl bg-white/70 p-5 shadow-card">
                {picked.has(s.id) && <span className="mb-1 inline-block rounded-full bg-sun px-3 py-0.5 text-sm font-bold text-navy">Picked for you{picked.get(s.id) ? `: ${picked.get(s.id)}` : ""}</span>}
                <span className="block font-display text-2xl text-ink-soft"><Icon name="lock" size={28} className="mr-1 inline-block align-[-4px]" />{s.title}</span>
                <span className="text-ink-soft">Ask your grown-up about this one.</span>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
