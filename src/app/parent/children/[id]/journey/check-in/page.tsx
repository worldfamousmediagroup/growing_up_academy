import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Button, Card, Container, Notice, inputClass } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { GOAL_PROGRESS, PACE } from "@/lib/journey/checkin";
import { currentGoals } from "@/lib/journey/checkin-server";
import { loadQuestionnaire } from "@/lib/journey/server";
import { createClient } from "@/lib/supabase/server";
import { saveCheckIn } from "../../../../journey/checkin-actions";

export const metadata = { title: "Monthly check-in" };

const ERRORS: Record<string, string> = {
  goals: "Please choose at least one goal for the next month.",
  pace: "Please tell us how the activities felt.",
  save: "We could not save the check-in. Please try again.",
};

/** A two-minute monthly check-in. Nothing here is a score. */
export default async function CheckInPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const adult = await requireParent();
  const { id } = await params;
  const { error } = await searchParams;
  const supabase = await createClient();
  const { data: child } = await supabase.from("child_profiles").select("id, nickname").eq("id", id).eq("household_id", adult.householdId).maybeSingle();
  if (!child) notFound();
  const [{ plan, goals }, questionnaire] = await Promise.all([currentGoals(supabase, child.id), loadQuestionnaire(supabase)]);
  if (!plan || !questionnaire) redirect(`/parent/children/${child.id}/journey`);
  const options = questionnaire.bank.goals;
  const label = (g: string) => options.find((o) => o.value === g)?.label ?? g;

  return (
    <Container className="max-w-3xl space-y-6 py-10">
      <p className="text-sm"><Link href={`/parent/children/${child.id}/journey`} className="text-royal underline">← {child.nickname}&apos;s Growth Journey</Link></p>
      <div>
        <h1 className="text-4xl">Monthly check-in for {child.nickname}</h1>
        <p className="mt-2 text-ink-soft">About two minutes. Your answers help keep the plan right for {child.nickname}. This is not a test, and there are no wrong answers.</p>
      </div>
      {error && ERRORS[error] && <Notice tone="error">{ERRORS[error]}</Notice>}
      <form action={saveCheckIn} className="space-y-6">
        <input type="hidden" name="childId" value={child.id} />
        {goals.length > 0 && (
          <Card className="space-y-4">
            <h2 className="text-2xl">How are the goals going?</h2>
            {goals.map((g) => (
              <fieldset key={g}>
                <legend className="font-bold">{label(g)}</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {GOAL_PROGRESS.map((p) => (
                    <label key={p.value} className="flex min-h-11 items-center gap-2 rounded-full bg-ivory px-4 has-[:checked]:bg-sky/30">
                      <input type="radio" name={`progress-${g}`} value={p.value} className="size-5 accent-royal" /> {p.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </Card>
        )}
        <Card className="space-y-3">
          <fieldset>
            <legend className="text-2xl">How did the activities feel?</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {PACE.map((p) => (
                <label key={p.value} className="flex min-h-11 items-center gap-2 rounded-full bg-ivory px-4 has-[:checked]:bg-sky/30">
                  <input type="radio" name="pace" value={p.value} defaultChecked={p.value === "about_right"} className="size-5 accent-royal" /> {p.label}
                </label>
              ))}
            </div>
          </fieldset>
        </Card>
        <Card className="space-y-3">
          <fieldset>
            <legend className="text-2xl">Goals for the next month</legend>
            <p className="text-ink-soft">Keep them, swap one, or choose new ones (up to {questionnaire.bank.max_goals}). Your first choice comes first.</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {options.map((o) => (
                <label key={o.value} className="flex min-h-11 items-center gap-3 rounded-xl bg-ivory px-3 has-[:checked]:bg-sky/30">
                  <input type="checkbox" name="goals" value={o.value} defaultChecked={goals.includes(o.value)} className="size-5 accent-royal" /> {o.label}
                </label>
              ))}
            </div>
          </fieldset>
        </Card>
        <Card className="space-y-4">
          <label className="block"><span className="text-xl font-bold">A win to celebrate (optional)</span>
            <textarea name="wins" maxLength={500} rows={2} className={`${inputClass} mt-2`} placeholder={`${child.nickname} thanked the bus driver without a reminder!`} />
          </label>
          <label className="block"><span className="text-xl font-bold">Anything else we should know? (optional)</span>
            <textarea name="notes" maxLength={500} rows={2} className={`${inputClass} mt-2`} />
          </label>
          <p className="text-sm text-ink-soft">Only grown-ups in your family can see this check-in. Helpers and {child.nickname} cannot.</p>
        </Card>
        <Button variant="gold">Save check-in</Button>
      </form>
    </Container>
  );
}
