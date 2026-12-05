import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, ButtonLink, Card, Container, Notice } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { GOAL_PROGRESS, PACE, compareGoals, difficultyFor, suggestPlanUpdate, type Pace } from "@/lib/journey/checkin";
import { loadQuestionnaire } from "@/lib/journey/server";
import { createClient } from "@/lib/supabase/server";
import { updatePlanFromCheckIn } from "../../../../../journey/checkin-actions";

export const metadata = { title: "Check-in saved" };

const DIFFICULTY: Record<string, string> = { easier: "easier", matched: "just right", challenging: "more challenging" };

/** The check-in summary: old goals next to new ones, and an optional plan update. */
export default async function CheckInResultPage({ params, searchParams }: { params: Promise<{ id: string; checkinId: string }>; searchParams: Promise<{ error?: string }> }) {
  const adult = await requireParent();
  const { id, checkinId } = await params;
  const { error } = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(checkinId)) notFound();
  const supabase = await createClient();
  const [{ data: child }, { data: c }, questionnaire] = await Promise.all([
    supabase.from("child_profiles").select("id, nickname, difficulty").eq("id", id).eq("household_id", adult.householdId).maybeSingle(),
    supabase.from("parent_checkins").select("id, created_at, old_goals, new_goals, goal_progress, pace, wins, notes, plan_updated_at").eq("id", checkinId).eq("child_id", id).maybeSingle(),
    loadQuestionnaire(supabase),
  ]);
  if (!child || !c) notFound();
  const label = (g: string) => questionnaire?.bank.goals.find((o) => o.value === g)?.label ?? g;
  const progress = c.goal_progress as Record<string, string>;
  const cmp = compareGoals(c.old_goals as string[], c.new_goals as string[]);
  const reasons = suggestPlanUpdate(cmp.changed, c.pace as Pace, progress);
  const nextDifficulty = difficultyFor(child.difficulty as "easier" | "matched" | "challenging", c.pace as Pace);

  return (
    <Container className="max-w-3xl space-y-6 py-10">
      <p className="text-sm"><Link href={`/parent/children/${child.id}/journey`} className="text-royal underline">← {child.nickname}&apos;s Growth Journey</Link></p>
      <h1 className="text-4xl">Check-in saved</h1>
      {error && <Notice tone="error">We could not build a new plan. Your current plan is unchanged. Please try again.</Notice>}
      {c.wins && <Card className="bg-gold/20"><p className="font-bold">🎉 Win of the month</p><p className="mt-1">{c.wins}</p></Card>}

      <Card className="space-y-4">
        <h2 className="text-2xl">Goals: last month and next month</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="font-bold text-ink-soft">Last month</h3>
            <ul className="mt-1 space-y-1">
              {(c.old_goals as string[]).map((g) => (
                <li key={g}>{label(g)} <span className="text-sm text-ink-soft">· {GOAL_PROGRESS.find((p) => p.value === progress[g])?.label ?? "Not answered"}</span>{cmp.dropped.includes(g) && <span className="ml-1 text-sm text-ink-soft">(set aside)</span>}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-bold text-ink-soft">Next month</h3>
            <ul className="mt-1 space-y-1">
              {(c.new_goals as string[]).map((g) => <li key={g}>⭐ {label(g)}{cmp.added.includes(g) && <span className="ml-1 rounded-full bg-sky/30 px-2 text-xs font-bold">New</span>}</li>)}
            </ul>
          </div>
        </div>
        <p className="text-ink-soft">Activities felt: <b>{PACE.find((p) => p.value === c.pace)?.label}</b>.</p>
      </Card>

      {c.plan_updated_at ? (
        <Notice tone="success">You built a new plan from this check-in. <Link href={`/parent/journey/${child.id}/plan`} className="font-bold underline">Open the plan</Link></Notice>
      ) : reasons.length > 0 ? (
        <Card className="space-y-3">
          <h2 className="text-2xl">Update the plan?</h2>
          <ul className="list-disc space-y-1 pl-6">{reasons.map((r) => <li key={r}>{r}</li>)}</ul>
          <p className="text-ink-soft">We will build a new plan for you to review. Your current plan stays until you approve the new one.</p>
          <form action={updatePlanFromCheckIn} className="space-y-3">
            <input type="hidden" name="childId" value={child.id} />
            <input type="hidden" name="checkinId" value={c.id} />
            {nextDifficulty !== child.difficulty && (
              <label className="flex min-h-11 items-center gap-3">
                <input type="checkbox" name="adjust" defaultChecked className="size-5 accent-royal" />
                Make activities {DIFFICULTY[nextDifficulty]} from now on
              </label>
            )}
            <Button variant="gold">Build a new plan to review</Button>
          </form>
        </Card>
      ) : (
        <Card className="space-y-3">
          <p>Everything is on track, so the plan stays as it is. See you next month!</p>
          <ButtonLink href={`/parent/children/${child.id}/journey`} variant="secondary">Back to the Growth Journey</ButtonLink>
        </Card>
      )}
    </Container>
  );
}
