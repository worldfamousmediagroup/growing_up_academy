import { Button, Card, Container, Notice, inputClass } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { HOW_DONE, HOW_DONE_LABEL, type HowDone } from "@/lib/learning-profile";
import { createClient } from "@/lib/supabase/server";
import { reviewSubmission } from "../actions";

export const metadata = { title: "Achievement approvals" };

type Row = {
  id: string;
  status: string;
  child_reflection: string | null;
  parent_feedback: string | null;
  how_done: HowDone[] | null;
  updated_at: string;
  child: { nickname: string } | null;
  achievement: { title: string; completion_requirements: string; badge: { name: string } | null } | null;
};

export default async function ApprovalsPage() {
  const adult = await requireParent();
  const supabase = await createClient();
  const { data } = await supabase
    .from("achievement_submissions")
    .select("id, status, child_reflection, parent_feedback, how_done, updated_at, child:child_profiles(nickname), achievement:achievements(title, completion_requirements, badge:badges(name))")
    .eq("household_id", adult.householdId)
    .in("status", ["ready_for_review", "approved", "more_practice"])
    .order("updated_at", { ascending: false })
    .limit(50);
  const rows = (data ?? []) as unknown as Row[];
  const waiting = rows.filter((r) => r.status === "ready_for_review");
  const done = rows.filter((r) => r.status !== "ready_for_review");

  return (
    <Container className="max-w-4xl space-y-8 py-10">
      <div>
        <h1 className="text-4xl">Achievement approvals</h1>
        <p className="mt-2 text-ink-soft">
          When your child finishes a real-world challenge, it waits here. You decide whether it is complete. Badges are only
          awarded after your approval.
        </p>
      </div>
      {waiting.length === 0 && <Notice>Nothing is waiting for you right now.</Notice>}
      {waiting.map((s) => (
        <Card key={s.id} className="space-y-4">
          <div>
            <p className="text-sm font-bold text-gold-deep">{s.child?.nickname} · {s.achievement?.badge?.name}</p>
            <h2 className="text-2xl">{s.achievement?.title}</h2>
            {s.achievement?.completion_requirements && <p className="mt-1 text-ink-soft">Complete when: {s.achievement.completion_requirements}</p>}
          </div>
          {s.child_reflection && (
            <blockquote className="rounded-xl bg-ivory p-4 italic">“{s.child_reflection}”</blockquote>
          )}
          <form action={reviewSubmission} className="space-y-3">
            <input type="hidden" name="id" value={s.id} />
            <label className="block">
              <span className="font-bold">A note for {s.child?.nickname} (optional)</span>
              <textarea name="feedback" maxLength={500} rows={2} className={`${inputClass} mt-2`} placeholder="I noticed how kindly you…" />
            </label>
            <fieldset className="rounded-xl bg-ivory p-3">
              <legend className="px-1 font-bold">How was it done? (optional, for your records)</legend>
              <p className="text-sm text-ink-soft">Every way earns exactly the same badge. Help and supports always count.</p>
              <div className="mt-2 grid gap-1 sm:grid-cols-2">
                {HOW_DONE.map((h) => (
                  <label key={h} className="flex min-h-11 items-center gap-3"><input type="checkbox" name="how_done" value={h} className="size-5 accent-royal" />{HOW_DONE_LABEL[h]}</label>
                ))}
              </div>
            </fieldset>
            <div className="flex flex-wrap gap-2">
              <Button name="decision" value="approved" variant="gold">Approve</Button>
              <Button name="decision" value="more_practice" variant="secondary">Ask for more practice</Button>
            </div>
          </form>
        </Card>
      ))}
      {done.length > 0 && (
        <section>
          <h2 className="text-2xl">Recently reviewed</h2>
          <ul className="mt-3 divide-y divide-navy/10 rounded-2xl bg-white shadow-card">
            {done.map((s) => (
              <li key={s.id} className="flex flex-wrap justify-between gap-2 p-4">
                <span>
                  {s.child?.nickname}: {s.achievement?.title}
                  {(s.how_done ?? []).length > 0 && <span className="block text-sm text-ink-soft">{(s.how_done ?? []).map((h) => HOW_DONE_LABEL[h]).join(", ")}</span>}
                </span>
                <span className="font-bold text-ink-soft">{s.status === "approved" ? "Approved" : "More practice"}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Container>
  );
}
