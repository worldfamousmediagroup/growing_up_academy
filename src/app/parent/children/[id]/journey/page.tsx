import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, ButtonLink, Card, Container, Notice } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { nextCheckIn } from "@/lib/journey/checkin";
import { FEELINGS, suggestAdaptations, type Difficulty, type Feeling } from "@/lib/journey/adapt";
import { weekPlan } from "@/lib/journey/schedule";
import { loadCompleted, loadQuestionnaire } from "@/lib/journey/server";
import { createClient } from "@/lib/supabase/server";
import { addProgramToPlan, retakeJourney, saveJourneySchedule } from "../../../journey/actions";
import { adaptPlan } from "../../../journey/checkin-actions";

export const metadata = { title: "Growth Journey" };

type Suggestion = { program: string; name: string; reason: string; premium: boolean };

const KIND: Record<string, string> = { welcome: "Welcome", lesson: "Lesson", storybook: "Storybook", game: "Game", achievement: "Challenge" };

/**
 * The parent's Growth Journey tab for one child: this week's calendar, goals
 * and milestones, schedule, progress, Every Ability suggestions and adding a
 * course by hand. Upgrade wording never suggests a child will fall behind.
 */
export default async function GrowthJourneyTab({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; added?: string; error?: string }> }) {
  const adult = await requireParent();
  const { id } = await params;
  const note = await searchParams;
  const supabase = await createClient();
  const { data: child } = await supabase
    .from("child_profiles")
    .select("id, nickname, difficulty, division:divisions(slug, name)")
    .eq("id", id)
    .eq("household_id", adult.householdId)
    .maybeSingle();
  if (!child) notFound();
  const division = child.division as unknown as { slug: string; name: string } | null;

  const { data: plans } = await supabase
    .from("learning_plans")
    .select("id, status, created_at, approved_at, suggestions, session:onboarding_sessions(completed_at)")
    .eq("child_id", child.id)
    .in("status", ["approved", "draft"])
    .order("created_at", { ascending: false });
  const plan = (plans ?? []).find((p) => p.status === "approved") ?? (plans ?? [])[0] ?? null;

  if (!plan) {
    return (
      <Container className="max-w-3xl space-y-6 py-10">
        <h1 className="text-4xl">{child.nickname}&apos;s Growth Journey</h1>
        <Card className="space-y-3">
          <p>Answer a few friendly questions and we will suggest a personal learning plan for {child.nickname}. It takes about 6 minutes, and you can stop any time.</p>
          <ButtonLink href={`/parent/journey/${child.id}`} variant="gold">Start My Growth Journey</ButtonLink>
        </Card>
      </Container>
    );
  }

  const [{ data: items }, { data: milestones }, { data: goals }, { data: profile }, completed, { data: subs }, { data: lessonsDone }, { data: booksDone }, { data: programs }, questionnaire] = await Promise.all([
    supabase.from("learning_plan_items").select("id, kind, item_key, title, horizon, status, is_premium, program_slug, source").eq("plan_id", plan.id).order("horizon").order("sort_order"),
    supabase.from("learning_milestones").select("title, horizon").eq("plan_id", plan.id).order("horizon").order("sort_order"),
    supabase.from("learning_goals").select("id, title, status, source").eq("child_id", child.id).order("status").order("rank", { nullsFirst: false }),
    supabase.from("child_journey_profiles").select("days, minutes, times, involvement").eq("child_id", child.id).maybeSingle(),
    loadCompleted(supabase, child.id),
    supabase.from("achievement_submissions").select("status").eq("child_id", child.id),
    supabase.from("lesson_progress").select("lesson_id").eq("child_id", child.id).eq("status", "completed"),
    supabase.from("storybook_progress").select("storybook_id").eq("child_id", child.id).not("finished_at", "is", null),
    supabase.from("programs").select("slug, name, requires_premium, release_state, program_divisions(divisions(slug))").eq("release_state", "available").order("sort_order"),
    loadQuestionnaire(supabase),
  ]);
  const { data: feelings } = await supabase.from("lesson_feelings").select("feeling, created_at, lesson:lessons(title)").eq("child_id", child.id).order("created_at", { ascending: false }).limit(10);
  const { data: lastCheckIn } = await supabase.from("parent_checkins").select("id, created_at").eq("child_id", child.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const checkIn = plan.status === "approved" ? nextCheckIn(plan.approved_at, lastCheckIn?.created_at ?? null) : null;

  const done = new Set(completed);
  const all = (items ?? []).filter((i) => i.status !== "removed");
  const inPlan = new Set(all.filter((i) => i.kind === "program").map((i) => i.program_slug));
  const activities = all
    .filter((i) => i.kind !== "program")
    .map((i) => ({ id: i.id, title: i.title, kind: i.kind, horizon: i.horizon, done: i.status === "done" || done.has(i.item_key) }));
  const weekOne = activities.filter((a) => a.horizon === 7);
  const adaptations = plan.status === "approved"
    ? suggestAdaptations({
        nickname: child.nickname,
        difficulty: (child.difficulty ?? "matched") as Difficulty,
        feelings: (feelings ?? []).map((f) => ({ feeling: f.feeling as Feeling, at: f.created_at })),
        weekOneTotal: weekOne.length,
        weekOneDone: weekOne.filter((a) => a.done).length,
      })
    : [];
  const days = profile?.days ?? "flexible";
  const minutes = profile?.minutes ?? 10;
  const week = weekPlan(activities, days, minutes);
  const schedule = questionnaire?.schedule ?? {};
  const submitted = (subs ?? []).filter((s) => s.status === "ready_for_review").length;
  const approved = (subs ?? []).filter((s) => s.status === "approved").length;
  const suggestions = ((plan.suggestions ?? []) as Suggestion[]).filter((s) => !inPlan.has(s.program));
  const addable = (programs ?? []).filter((p) => {
    const divisions = (p.program_divisions as unknown as { divisions: { slug: string } | null }[]).map((d) => d.divisions?.slug);
    return !inPlan.has(p.slug) && divisions.includes(division?.slug ?? "junior");
  });
  const finishedOn = (plan.session as unknown as { completed_at: string | null } | null)?.completed_at;
  const dateText = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "");

  return (
    <Container className="max-w-5xl space-y-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-bold text-royal">{division?.name}</p>
          <h1 className="text-4xl">{child.nickname}&apos;s Growth Journey</h1>
          <p className="text-ink-soft">
            {plan.status === "approved" ? `Plan approved ${dateText(plan.approved_at)}.` : "This plan is waiting for your approval."} It is a set of suggestions, not a test result or a diagnosis.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href={`/parent/journey/${child.id}/plan`} variant={plan.status === "approved" ? "secondary" : "gold"}>
            {plan.status === "approved" ? "See the full plan" : "Review and approve the plan"}
          </ButtonLink>
          <ButtonLink href={`/parent/children/${child.id}/learning`} variant="secondary">Learning settings</ButtonLink>
        </div>
      </div>
      {note.saved === "schedule" && <Notice tone="success">Schedule saved. This week&apos;s calendar is updated.</Notice>}
      {note.added && <Notice tone="success">Course added to the plan.</Notice>}
      {note.error && <Notice tone="error">That change could not be saved. Please try again.</Notice>}

      {adaptations.length > 0 && (
        <Card className="space-y-4 ring-2 ring-sky" id="suggestions">
          <h2 className="text-2xl">Suggested changes</h2>
          <p className="text-ink-soft">Based on what {child.nickname} did and said lately. Nothing changes unless you build and approve a new plan.</p>
          {adaptations.map((a) => (
            <div key={a.kind} className="rounded-2xl bg-ivory p-4">
              <h3 className="text-lg">{a.kind === "easier" ? "Make activities a little easier" : a.kind === "harder" ? "Add a little more challenge" : "Move on to what's next"}</h3>
              <ul className="mt-1 list-disc pl-6">{a.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
              <form action={adaptPlan} className="mt-3">
                <input type="hidden" name="childId" value={child.id} />
                <input type="hidden" name="kind" value={a.kind} />
                <Button variant="secondary">Build a new plan to review</Button>
              </form>
            </div>
          ))}
        </Card>
      )}

      {checkIn && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card className={`space-y-2 ${checkIn.isDue ? "ring-2 ring-gold" : ""}`}>
            <h2 className="text-2xl">Monthly check-in</h2>
            <p className="text-ink-soft">
              {checkIn.isDue ? `Time for a two-minute check-in on how ${child.nickname} is doing.` : `Next check-in in ${checkIn.days} day${checkIn.days === 1 ? "" : "s"}. You can do it early any time.`}
            </p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href={`/parent/children/${child.id}/journey/check-in`} variant={checkIn.isDue ? "gold" : "secondary"}>Start the check-in</ButtonLink>
              {lastCheckIn && <Link href={`/parent/children/${child.id}/journey/check-in/${lastCheckIn.id}`} className="self-center font-bold text-royal underline">Last check-in</Link>}
            </div>
          </Card>
          <Card className="space-y-2">
            <h2 className="text-2xl">Weekly report</h2>
            <p className="text-ink-soft">What {child.nickname} finished this week, what&apos;s coming up and something to talk about together.</p>
            <ButtonLink href={`/parent/children/${child.id}/journey/report`} variant="secondary">See this week&apos;s report</ButtonLink>
          </Card>
        </div>
      )}

      <Card className="space-y-4" id="week">
        <h2 className="text-2xl">This week</h2>
        <p className="text-ink-soft">Activities are placed on your chosen days. A missed day is fine: unfinished activities simply move to the next session.</p>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {week.sessions.map((s) => (
            <li key={s.day} className="rounded-2xl bg-sky/10 p-4">
              <h3 className="text-lg">{days === "flexible" ? `${s.day} (or any day)` : s.day}</h3>
              {s.items.length === 0 ? (
                <p className="text-ink-soft">Free choice: any place on campus.</p>
              ) : (
                <ul className="mt-1 space-y-1">
                  {s.items.map((i) => <li key={i.id}><span className="text-sm font-bold text-ink-soft">{KIND[i.kind] ?? i.kind}:</span> {i.title}</li>)}
                </ul>
              )}
            </li>
          ))}
        </ol>
        {week.challenges.length > 0 && (
          <p><b>Real-world challenges to try together:</b> {week.challenges.map((c) => c.title).join(" · ")}</p>
        )}
        {week.later > 0 && <p className="text-sm text-ink-soft">{week.later} more activities wait for the following weeks.</p>}
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="text-2xl">Goals and milestones</h2>
          <ul className="space-y-1">
            {(goals ?? []).filter((g) => g.status === "active").map((g) => <li key={g.id}>⭐ {g.title}</li>)}
          </ul>
          {(milestones ?? []).length > 0 && (
            <>
              <h3 className="text-lg">Milestones</h3>
              <ul className="space-y-1 text-ink-soft">
                {(milestones ?? []).map((m) => <li key={m.title}>{m.title} (around {m.horizon} days)</li>)}
              </ul>
            </>
          )}
          <Link href={`/parent/children/${child.id}/learning#goals`} className="font-bold text-royal underline">Add, reorder or finish goals</Link>
        </Card>

        <Card className="space-y-3">
          <h2 className="text-2xl">Progress</h2>
          <dl className="grid grid-cols-2 gap-3">
            {[
              ["Lessons finished", (lessonsDone ?? []).length],
              ["Storybooks finished", (booksDone ?? []).length],
              ["Challenges waiting for you", submitted],
              ["Challenges approved", approved],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-ivory p-3">
                <dt className="text-sm text-ink-soft">{label}</dt>
                <dd className="text-3xl font-bold text-navy">{value}</dd>
              </div>
            ))}
          </dl>
          {submitted > 0 && <Link href="/parent/achievements" className="font-bold text-royal underline">Review challenges</Link>}
          {(feelings ?? []).length > 0 && (
            <div>
              <h3 className="text-lg">How lessons felt</h3>
              <ul className="space-y-1 text-sm">
                {(feelings ?? []).slice(0, 5).map((f, i) => {
                  const look = FEELINGS.find((x) => x.value === f.feeling);
                  return <li key={i}><span aria-hidden="true">{look?.emoji}</span> {(f.lesson as unknown as { title: string } | null)?.title}: {look?.label}</li>;
                })}
              </ul>
            </div>
          )}
          <p className="text-sm text-ink-soft">Progress belongs to {child.nickname} alone. There are no rankings and no streaks.</p>
        </Card>
      </div>

      <Card className="space-y-4" id="schedule">
        <h2 className="text-2xl">Weekly schedule</h2>
        <form action={saveJourneySchedule} className="grid gap-4 md:grid-cols-2">
          <input type="hidden" name="childId" value={child.id} />
          <label className="block">
            <span className="font-bold">How often</span>
            <select name="days" defaultValue={days} className="mt-1 block min-h-11 w-full rounded-xl border border-navy/20 px-3">
              {(schedule.days ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="font-bold">Minutes a session</span>
            <input name="minutes" type="number" min={3} max={60} defaultValue={minutes} className="mt-1 block min-h-11 w-full rounded-xl border border-navy/20 px-3" />
          </label>
          <fieldset>
            <legend className="font-bold">Best times</legend>
            <div className="mt-1 flex flex-wrap gap-3">
              {(schedule.times ?? []).map((o) => (
                <label key={o.value} className="flex min-h-11 items-center gap-2">
                  <input type="checkbox" name="times" value={o.value} defaultChecked={(profile?.times ?? []).includes(o.value)} className="size-5" />
                  {o.label}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block">
            <span className="font-bold">How involved you would like to be</span>
            <select name="involvement" defaultValue={profile?.involvement ?? "flexible"} className="mt-1 block min-h-11 w-full rounded-xl border border-navy/20 px-3">
              {(schedule.involvement ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
          <div className="md:col-span-2"><Button>Save schedule</Button></div>
        </form>
      </Card>

      {suggestions.length > 0 && (
        <Card className="space-y-3" id="suggestions">
          <h2 className="text-2xl">You might also like</h2>
          <p className="text-ink-soft">Optional Every Ability courses that match your goals. They are only added if you choose.</p>
          <ul className="grid gap-3 md:grid-cols-2">
            {suggestions.map((s) => (
              <li key={s.program} className="space-y-2 rounded-2xl bg-sky/10 p-4">
                <p className="text-lg font-bold">{s.name}{s.premium && <span className="ml-2 rounded-full bg-gold-light px-2 py-0.5 text-xs">Included with Premium</span>}</p>
                <p className="text-ink-soft">{s.reason}</p>
                <form action={addProgramToPlan}>
                  <input type="hidden" name="childId" value={child.id} />
                  <input type="hidden" name="planId" value={plan.id} />
                  <input type="hidden" name="program" value={s.program} />
                  <Button variant="secondary">Add {s.name}</Button>
                </form>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="space-y-3" id="add-course">
        <h2 className="text-2xl">Add a course</h2>
        <p className="text-ink-soft">Choose any available course for the {division?.name ?? "child's division"}. Premium courses are labeled.</p>
        {addable.length === 0 ? (
          <p className="text-ink-soft">Every available course is already in the plan.</p>
        ) : (
          <form action={addProgramToPlan} className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="childId" value={child.id} />
            <input type="hidden" name="planId" value={plan.id} />
            <label className="block">
              <span className="font-bold">Course</span>
              <select name="program" className="mt-1 block min-h-11 rounded-xl border border-navy/20 px-3">
                {addable.map((p) => <option key={p.slug} value={p.slug}>{p.name}{p.requires_premium ? " (Included with Premium)" : ""}</option>)}
              </select>
            </label>
            <Button variant="secondary">Add to plan</Button>
          </form>
        )}
      </Card>

      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl">Your onboarding answers</h2>
          <p className="text-ink-soft">{finishedOn ? `Answered ${dateText(finishedOn)}.` : "Answered during onboarding."} Changing them builds a new plan; earlier plans are kept in history.</p>
        </div>
        <form action={retakeJourney}>
          <input type="hidden" name="childId" value={child.id} />
          <Button variant="secondary">Change answers</Button>
        </form>
      </Card>
    </Container>
  );
}
