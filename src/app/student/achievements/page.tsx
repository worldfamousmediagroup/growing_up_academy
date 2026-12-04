import { Button, SampleLabel } from "@/components/ui";
import { requireChild } from "@/lib/auth";
import { createPublicClient } from "@/lib/supabase/server";
import { sendForReview, startAchievement } from "../actions";

export const metadata = { title: "My challenges" };

const STATUS: Record<string, string> = {
  in_progress: "Working on it",
  ready_for_review: "Waiting for your grown-up",
  more_practice: "Let's practise a bit more",
  approved: "Approved!",
  completed: "Complete!",
};

export default async function ChallengesPage() {
  const { token } = await requireChild();
  const supabase = createPublicClient();
  const [{ data: achievements }, { data: mine }] = await Promise.all([
    supabase.from("achievements").select("id, number, title, objective, instructions, reflection_prompt, is_sample, badge:badges(name, sort_order)").eq("status", "published").order("number").limit(40),
    supabase.rpc("child_submissions", { token }),
  ]);
  type Mine = { id: string; achievement_id: string; status: string; parent_feedback: string | null };
  const byAchievement = new Map(((mine ?? []) as Mine[]).map((s) => [s.achievement_id, s]));
  return (
    <div className="space-y-6">
      <h1 className="font-display text-4xl text-royal">My challenges</h1>
      <p className="text-lg text-ink-soft">Try these in real life. When you are done, tell your grown-up and send it for their approval.</p>
      {(achievements ?? []).length === 0 && (
        <p className="rounded-3xl bg-white p-8 text-center text-xl shadow-card">New challenges are being prepared. Check back soon!</p>
      )}
      <ul className="grid gap-4 md:grid-cols-2">
        {(achievements ?? []).map((a) => {
          const s = byAchievement.get(a.id);
          return (
            <li key={a.id} className="space-y-3 rounded-3xl bg-white p-6 shadow-card">
              <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-gold-deep">{(a.badge as unknown as { name: string } | null)?.name}{a.is_sample && <SampleLabel>Sample wording</SampleLabel>}</p>
              <h2 className="font-display text-2xl">{a.title}</h2>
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
    </div>
  );
}
