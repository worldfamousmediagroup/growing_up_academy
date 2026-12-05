import { notFound } from "next/navigation";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { CrewCharacter } from "@/components/crew";
import { Button, ButtonLink, Card, Container, Notice } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { readAvatar } from "@/lib/avatars";
import { loadQuestionnaire } from "@/lib/journey/server";
import { createClient } from "@/lib/supabase/server";
import { addProgramToPlan, approvePlan, retakeJourney, setPlanItemStatus } from "../../actions";

export const metadata = { title: "Your child's Growth Journey" };

type Item = { id: string; kind: string; title: string; horizon: number; reason: string; is_premium: boolean; status: string; program_slug: string | null };

const KIND_LABEL: Record<string, string> = { welcome: "Welcome", lesson: "Lesson", storybook: "Storybook", game: "Game", achievement: "Real-world challenge" };
const DAY_LABEL: Record<string, string> = { "2": "2 days a week", "3": "3 days a week", "4": "4 days a week", "5": "5 days a week", flexible: "A flexible schedule" };

export default async function PlanPage({ params, searchParams }: { params: Promise<{ childId: string }>; searchParams: Promise<{ approved?: string; from?: string }> }) {
  const adult = await requireParent();
  const { childId } = await params;
  const { approved, from } = await searchParams;
  const supabase = await createClient();
  const { data: child } = await supabase
    .from("child_profiles")
    .select("id, nickname, avatar, division:divisions(name)")
    .eq("id", childId)
    .eq("household_id", adult.householdId)
    .maybeSingle();
  if (!child) notFound();

  const { data: plans } = await supabase
    .from("learning_plans")
    .select("id, status, session_id, created_at, approved_at, suggestions")
    .eq("child_id", child.id)
    .in("status", ["draft", "approved"])
    .order("created_at", { ascending: false });
  const plan = (plans ?? [])[0];
  if (!plan) {
    return (
      <Container className="max-w-3xl space-y-6 py-10">
        <h1 className="text-4xl">{child.nickname}&apos;s Growth Journey</h1>
        <p>There is no plan yet.</p>
        <ButtonLink href={`/parent/journey/${child.id}`}>Get started</ButtonLink>
      </Container>
    );
  }

  const [{ data: items }, { data: milestones }, { data: profile }, { data: answers }, questionnaire] = await Promise.all([
    supabase.from("learning_plan_items").select("id, kind, title, horizon, reason, is_premium, status, program_slug").eq("plan_id", plan.id).order("sort_order"),
    supabase.from("learning_milestones").select("title, child_title, horizon").eq("plan_id", plan.id).order("sort_order"),
    supabase.from("child_journey_profiles").select("strengths, days, minutes, times, involvement").eq("child_id", child.id).maybeSingle(),
    plan.session_id
      ? supabase.from("assessment_responses").select("question_key, value").eq("session_id", plan.session_id).in("question_key", ["goals", "comfort"])
      : Promise.resolve({ data: [] as { question_key: string; value: unknown }[] }),
    loadQuestionnaire(supabase),
  ]);
  const all = (items ?? []) as Item[];
  const programs = all.filter((i) => i.kind === "program");
  const activities = all.filter((i) => i.kind !== "program");
  const label = (key: string, v: string) => questionnaire?.options[key]?.find((o) => o.value === v)?.label ?? v;
  const answer = (k: string) => ((answers ?? []).find((a) => a.question_key === k)?.value as string[] | undefined) ?? [];
  const strengths = (profile?.strengths ?? []).map((s: string) => label("strengths", s));
  const goals = answer("goals").map((g) => label("goals", g));
  const comfort = answer("comfort").map((c) => label("comfort", c));
  const planned = new Set((items ?? []).filter((i) => i.kind === "program" && i.status !== "removed").map((i) => i.program_slug));
  const suggestionList = ((plan.suggestions ?? []) as { program: string; name: string; reason: string; premium: boolean }[]).filter((s) => !planned.has(s.program));
  const firstChallenge = activities.find((i) => i.kind === "achievement" && i.horizon === 7 && i.status !== "removed");
  const division = (child.division as unknown as { name: string } | null)?.name;

  const row = (i: Item) => (
    <li key={i.id} className={`flex flex-wrap items-start justify-between gap-3 rounded-2xl bg-ivory p-4 ${i.status === "removed" ? "opacity-50" : ""}`}>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold uppercase tracking-wide text-ink-soft">{KIND_LABEL[i.kind] ?? i.kind}</p>
        <p className="text-lg font-semibold">{i.title}</p>
        <p className="text-ink-soft">{i.reason}</p>
        {i.is_premium && <p className="mt-1 inline-block rounded-full bg-gold-light px-3 py-0.5 text-sm font-bold">Included with Premium</p>}
      </div>
      {i.kind !== "welcome" && (
        <form action={setPlanItemStatus}>
          <input type="hidden" name="childId" value={child.id} />
          <input type="hidden" name="itemId" value={i.id} />
          <input type="hidden" name="status" value={i.status === "removed" ? "planned" : "removed"} />
          <button className="min-h-11 rounded-full px-4 font-bold text-navy ring-1 ring-navy/15 hover:ring-navy/35">
            {i.status === "removed" ? "Put back" : "Remove"}
            <span className="sr-only"> {i.title}</span>
          </button>
        </form>
      )}
    </li>
  );

  return (
    <Container className="max-w-5xl space-y-8 py-10">
      {from === "check-in" && <Notice tone="info">Here is a new plan built from your check-in. Each suggestion shows its reason. Your current plan stays until you approve this one.</Notice>}
      {(from === "activity" || from === "next") && <Notice tone="info">Here is a new plan based on {child.nickname}&apos;s recent activity. Each suggestion shows its reason. Your current plan stays until you approve this one.</Notice>}
      {approved && <Notice tone="success">Plan approved. {child.nickname} will see it the next time they open the academy.</Notice>}
      <header className="flex flex-wrap items-center gap-6">
        <Avatar avatar={readAvatar(child.avatar)} size={110} label={`${child.nickname}'s avatar`} />
        <div className="flex-1">
          <p className="kid-font text-sm font-bold uppercase tracking-[0.18em] text-royal">My Growth Journey</p>
          <h1 className="text-4xl md:text-5xl">Your Child&apos;s Growth Journey Is Ready!</h1>
          <p className="mt-1 text-lg text-ink-soft">
            {child.nickname}
            {division ? ` · ${division}` : ""} · {plan.status === "approved" ? "Approved plan" : "Draft for your review"}
          </p>
        </div>
        <CrewCharacter slug="jordan" size={130} mood="cheer" wave />
      </header>

      <p className="rounded-2xl bg-white p-4 shadow-card">
        This is a learning plan made from your answers. It is not a test result, an evaluation or a diagnosis, and you can change any part of it.
      </p>

      <div className="grid gap-5 md:grid-cols-2">
        <Card className="space-y-2">
          <h2 className="text-2xl">What {child.nickname} does well</h2>
          {strengths.length ? <p>{strengths.join(" · ")}</p> : <p className="text-ink-soft">Add strengths any time by changing your answers.</p>}
        </Card>
        <Card className="space-y-2">
          <h2 className="text-2xl">Your goals</h2>
          {goals.length ? (
            <ol className="list-decimal space-y-1 pl-6">
              {goals.map((g) => <li key={g}>{g}</li>)}
            </ol>
          ) : (
            <p className="text-ink-soft">No goals chosen yet.</p>
          )}
        </Card>
        <Card className="space-y-2">
          <h2 className="text-2xl">Learning settings</h2>
          {comfort.length ? <p>{comfort.join(" · ")}</p> : <p className="text-ink-soft">Standard settings. Change them any time.</p>}
          <p className="text-ink-soft">
            Your answers were added to {child.nickname}&apos;s Learning settings and goals. Settings you chose before stay as they were.{" "}
            <Link href={`/parent/children/${child.id}/learning`} className="font-bold text-royal underline">
              Change learning settings and goals
            </Link>
          </p>
        </Card>
        <Card className="space-y-2">
          <h2 className="text-2xl">Weekly schedule</h2>
          <p>
            {DAY_LABEL[profile?.days ?? "flexible"]}, about {profile?.minutes ?? 10} minutes a session
            {(profile?.times ?? []).length ? ` (${(profile?.times as string[]).map((t) => label("times", t).toLowerCase()).join(", ")})` : ""}.
          </p>
          <p className="text-ink-soft">Missed days never count against {child.nickname}.</p>
        </Card>
      </div>

      <section className="space-y-3">
        <h2 className="text-3xl">Recommended programs</h2>
        {programs.length === 0 ? <p className="text-ink-soft">No programs matched yet. Try choosing a goal.</p> : <ul className="space-y-3">{programs.map(row)}</ul>}
      </section>

      {[7, 30, 90].map((h) => {
        const list = activities.filter((i) => i.horizon === h);
        if (!list.length) return null;
        return (
          <section key={h} className="space-y-3">
            <h2 className="text-3xl">{h === 7 ? "First 7 days" : h === 30 ? "First 30 days" : "First 90 days"}</h2>
            <ul className="space-y-3">{list.map(row)}</ul>
          </section>
        );
      })}

      <div className="grid gap-5 md:grid-cols-2">
        {firstChallenge && (
          <Card className="space-y-2">
            <h2 className="text-2xl">First real-world challenge</h2>
            <p className="text-lg font-semibold">{firstChallenge.title}</p>
            <p className="text-ink-soft">No photos or videos are ever needed. You simply confirm it together.</p>
          </Card>
        )}
        {(milestones ?? []).length > 0 && (
          <Card className="space-y-2">
            <h2 className="text-2xl">Milestones</h2>
            <ul className="space-y-1">
              {(milestones ?? []).map((m) => (
                <li key={m.title}>
                  {m.title} <span className="text-ink-soft">({m.horizon} days, shown to {child.nickname} as &ldquo;{m.child_title}&rdquo;)</span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>

      {suggestionList.length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-2xl">You might also like</h2>
          <p className="text-ink-soft">Optional Every Ability courses that match your goals. They are only added to the plan if you choose.</p>
          <ul className="grid gap-3 md:grid-cols-2">
            {suggestionList.map((s) => (
              <li key={s.program} className="space-y-2 rounded-2xl bg-sky/10 p-4">
                <p className="text-lg font-bold">{s.name}{s.premium && <span className="ml-2 rounded-full bg-gold-light px-2 py-0.5 text-xs">Included with Premium</span>}</p>
                <p className="text-ink-soft">{s.reason}</p>
                <form action={addProgramToPlan}>
                  <input type="hidden" name="childId" value={child.id} />
                  <input type="hidden" name="planId" value={plan.id} />
                  <input type="hidden" name="program" value={s.program} />
                  <input type="hidden" name="back" value="plan" />
                  <Button variant="secondary">Add {s.name}</Button>
                </form>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="sticky bottom-0 flex flex-wrap gap-3 rounded-2xl bg-ivory/95 py-4 backdrop-blur">
        {plan.status === "draft" && (
          <form action={approvePlan}>
            <input type="hidden" name="childId" value={child.id} />
            <input type="hidden" name="planId" value={plan.id} />
            <Button type="submit" className="min-h-14 px-7 text-lg">Approve plan</Button>
          </form>
        )}
        <form action={retakeJourney}>
          <input type="hidden" name="childId" value={child.id} />
          <Button type="submit" variant="secondary" className="min-h-14">Change answers, goals or settings</Button>
        </form>
        <Link href="/parent" className="min-h-14 rounded-full px-5 py-4 font-bold text-navy hover:bg-navy/5">
          Back to dashboard
        </Link>
      </div>
    </Container>
  );
}
