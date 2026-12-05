import { SpeechBubble } from "@/components/crew";
import { Button, SampleLabel } from "@/components/ui";
import { requireChild } from "@/lib/auth";
import { createPublicClient } from "@/lib/supabase/server";
import { sendForReview, startAchievement } from "../actions";
import { PageTitle } from "@/components/gua/ui";

export const metadata = { title: "My challenges" };

const STATUS: Record<string, string> = {
  in_progress: "Working on it",
  ready_for_review: "Waiting for your grown-up",
  more_practice: "Let's practise a bit more",
  approved: "Approved!",
  completed: "Complete!",
};

export default async function ChallengesPage() {
  const { token, child } = await requireChild();
  const supabase = createPublicClient();
  const [{ data: badgeRows }, { data: mine }] = await Promise.all([
    supabase
      .from("badges")
      .select("id, slug, name, sort_order, program:achievement_programs(slug, program:programs(name, release_state, requires_premium)), achievements(id, number, title, objective, instructions, reflection_prompt, is_sample)")
      .order("sort_order"),
    supabase.rpc("child_submissions", { token }),
  ]);
  type Program = { slug: string; program: { name: string; release_state: string; requires_premium: boolean } | null } | null;
  // Only badges from programs this child can use; Charm School first, then the others.
  const badges = (badgeRows ?? [])
    .map((b) => ({ ...b, program: b.program as unknown as Program }))
    .filter((b) => {
      const p = b.program?.program;
      return !p || (p.release_state === "available" && (!p.requires_premium || child.premium));
    })
    .sort((a, b) => Number(a.program?.slug !== "charm-school-handbook") - Number(b.program?.slug !== "charm-school-handbook") || a.sort_order - b.sort_order);
  const achievements = badges.flatMap((b) => b.achievements);
  type Mine = { id: string; achievement_id: string; status: string; parent_feedback: string | null };
  const byAchievement = new Map(((mine ?? []) as Mine[]).map((s) => [s.achievement_id, s]));
  return (
    <div className="space-y-6">
      <PageTitle icon="target" title="My challenges" />
      <SpeechBubble slug="cameron" size={120}>Try these in real life! When you&apos;re done, tell your grown-up and send it for their approval.</SpeechBubble>
      {achievements.length === 0 && (
        <p className="rounded-3xl bg-white p-8 text-center text-xl shadow-card">New challenges are being prepared. Check back soon!</p>
      )}
      {badges.length > 1 && (
        <nav aria-label="Badges" className="flex flex-wrap gap-2">
          {badges.map((b) => <a key={b.id} href={`#badge-${b.slug}`} className="rounded-full bg-white px-4 py-2 font-bold shadow-card">{b.name}</a>)}
        </nav>
      )}
      {badges.filter((b) => b.achievements.length > 0).map((b) => (
        <section key={b.id} id={`badge-${b.slug}`} aria-labelledby={`h-${b.slug}`} className="scroll-mt-4 space-y-4">
          <h2 id={`h-${b.slug}`} className="font-display text-3xl text-royal">{b.name}</h2>
          {b.program?.slug !== "charm-school-handbook" && b.program?.program && <p className="-mt-3 text-ink-soft">{b.program.program.name}</p>}
          {b.program?.slug === "every-ability-handbook" && <p className="-mt-3 text-ink-soft">Every Ability Handbook. Doing it with help or your own tools counts just the same.</p>}
          <ul className="grid gap-4 md:grid-cols-2">
            {[...b.achievements].sort((x, y) => x.number - y.number).map((a) => {
              const s = byAchievement.get(a.id);
              return (
                <li key={a.id} id={`challenge-${a.id}`} className="scroll-mt-4 space-y-3 rounded-3xl bg-white p-6 shadow-card">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-gold-deep">Challenge {a.number}{a.is_sample && <SampleLabel>Sample wording</SampleLabel>}</p>
                  <h3 className="font-display text-2xl">{a.title}</h3>
                  <p>{a.instructions || a.objective}</p>
                  {s && <p className="font-bold text-royal">{STATUS[s.status] ?? s.status}</p>}
                  {s?.parent_feedback && <p className="rounded-2xl bg-ivory p-3 italic">Your grown-up says: “{s.parent_feedback}”</p>}
                  {!s && (
                    <form action={startAchievement}>
                      <input type="hidden" name="achievementId" value={a.id} />
                      <Button variant="secondary">Start this challenge</Button>
                    </form>
                  )}
                  {s && ["in_progress", "more_practice", "not_started"].includes(s.status) && (
                    <form action={sendForReview} className="space-y-2">
                      <input type="hidden" name="id" value={s.id} />
                      <label className="block">
                        <span className="font-bold">{a.reflection_prompt || "How did it go?"}</span>
                        <textarea name="reflection" maxLength={500} rows={2} className="mt-1 w-full rounded-2xl border border-navy/20 p-3" />
                      </label>
                      <Button variant="gold">I did it! Send to my grown-up</Button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
