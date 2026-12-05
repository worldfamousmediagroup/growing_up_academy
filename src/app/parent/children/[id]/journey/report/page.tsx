import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, Container } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { type ReportEvent, buildWeeklyReport, isoDay, parseWeek } from "@/lib/journey/checkin";
import { weekPlan } from "@/lib/journey/schedule";
import { loadCompleted } from "@/lib/journey/server";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Weekly report" };

const ICON: Record<ReportEvent["kind"], string> = { lesson: "✅", storybook: "📖", challenge: "🌟", badge: "🏅" };
const VERB: Record<ReportEvent["kind"], string> = { lesson: "Finished the lesson", storybook: "Read", challenge: "Completed the challenge", badge: "Earned the badge" };
const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

/**
 * The weekly report, shown in the app (email comes later and needs approval).
 * What happened, what's next and a conversation starter. No scores, no ranks.
 */
export default async function WeeklyReportPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ week?: string }> }) {
  const adult = await requireParent();
  const { id } = await params;
  const { week: raw } = await searchParams;
  const supabase = await createClient();
  const { data: child } = await supabase.from("child_profiles").select("id, nickname").eq("id", id).eq("household_id", adult.householdId).maybeSingle();
  if (!child) notFound();
  const { start, end } = parseWeek(raw);
  const from = start.toISOString();
  const to = end.toISOString();

  const [{ data: lessons }, { data: books }, { data: challenges }, { data: badges }, { data: plan }, { data: profile }, completed] = await Promise.all([
    supabase.from("lesson_progress").select("completed_at, lesson:lessons(title)").eq("child_id", child.id).eq("status", "completed").gte("completed_at", from).lt("completed_at", to),
    supabase.from("storybook_progress").select("finished_at, book:storybooks(title)").eq("child_id", child.id).gte("finished_at", from).lt("finished_at", to),
    supabase.from("achievement_submissions").select("updated_at, achievement:achievements(title)").eq("child_id", child.id).eq("status", "approved").gte("updated_at", from).lt("updated_at", to),
    supabase.from("badge_awards").select("awarded_at, badge:badges(name)").eq("child_id", child.id).gte("awarded_at", from).lt("awarded_at", to),
    supabase.from("learning_plans").select("id").eq("child_id", child.id).eq("status", "approved").maybeSingle(),
    supabase.from("child_journey_profiles").select("days, minutes").eq("child_id", child.id).maybeSingle(),
    loadCompleted(supabase, child.id),
  ]);
  const title = (v: unknown, k: string) => ((v as Record<string, string> | null)?.[k] ?? "");
  const events: ReportEvent[] = [
    ...(lessons ?? []).map((r) => ({ kind: "lesson" as const, title: title(r.lesson, "title"), at: r.completed_at! })),
    ...(books ?? []).map((r) => ({ kind: "storybook" as const, title: title(r.book, "title"), at: r.finished_at! })),
    ...(challenges ?? []).map((r) => ({ kind: "challenge" as const, title: title(r.achievement, "title"), at: r.updated_at })),
    ...(badges ?? []).map((r) => ({ kind: "badge" as const, title: title(r.badge, "name"), at: r.awarded_at })),
  ];
  const report = buildWeeklyReport(child.nickname, events, start, end);

  // What's next: the first activities still open in the plan.
  const { data: items } = plan
    ? await supabase.from("learning_plan_items").select("id, kind, item_key, title, horizon, status").eq("plan_id", plan.id).neq("status", "removed").neq("kind", "program").order("horizon").order("sort_order")
    : { data: [] };
  const done = new Set(completed);
  const next = weekPlan(
    (items ?? []).map((i) => ({ id: i.id, title: i.title, kind: i.kind, horizon: i.horizon, done: i.status === "done" || done.has(i.item_key) })),
    profile?.days ?? "flexible",
    profile?.minutes ?? 10,
  );
  const upNext = next.sessions.flatMap((s) => s.items).slice(0, 4);
  const starter = report.events.find((e) => e.kind === "lesson" || e.kind === "storybook");
  const prev = new Date(start.getTime() - 7 * 86400000);
  const isCurrent = parseWeek(undefined).start.getTime() === start.getTime();

  return (
    <Container className="max-w-3xl space-y-6 py-10">
      <p className="text-sm"><Link href={`/parent/children/${child.id}/journey`} className="text-royal underline">← {child.nickname}&apos;s Growth Journey</Link></p>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-bold text-royal">Weekly report</p>
          <h1 className="text-4xl">{fmt(start)} to {fmt(new Date(end.getTime() - 86400000))}</h1>
        </div>
        <nav aria-label="Weeks" className="flex gap-3 font-bold">
          <Link href={`?week=${isoDay(prev)}`} className="text-royal underline">← Earlier week</Link>
          {!isCurrent && <Link href={`?week=${isoDay(end)}`} className="text-royal underline">Later week →</Link>}
        </nav>
      </div>
      <Card className="bg-sky/10"><p className="text-xl font-bold">{report.headline}</p></Card>

      <Card className="space-y-3">
        <h2 className="text-2xl">This week</h2>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {([["Lessons", report.totals.lesson], ["Storybooks", report.totals.storybook], ["Challenges", report.totals.challenge], ["Badges", report.totals.badge]] as const).map(([l, v]) => (
            <div key={l} className="rounded-2xl bg-ivory p-3 text-center"><dt className="text-sm text-ink-soft">{l}</dt><dd className="text-3xl font-bold text-navy">{v}</dd></div>
          ))}
        </dl>
        {report.events.length > 0 && (
          <ul className="space-y-1">
            {report.events.map((e, i) => <li key={i}>{ICON[e.kind]} {VERB[e.kind]} <b>{e.title}</b></li>)}
          </ul>
        )}
      </Card>

      {upNext.length > 0 && (
        <Card className="space-y-2">
          <h2 className="text-2xl">Coming up</h2>
          <ul className="list-disc pl-6">{upNext.map((i) => <li key={i.id}>{i.title}</li>)}</ul>
        </Card>
      )}

      <Card className="space-y-2">
        <h2 className="text-2xl">Talk about it together</h2>
        <p>{starter ? `Ask ${child.nickname}: "What was your favorite part of ${starter.title}?"` : `Ask ${child.nickname}: "What is something kind you did for someone this week?"`}</p>
      </Card>
      <p className="text-sm text-ink-soft">This report is for your family only. There are no scores, rankings or streaks.</p>
    </Container>
  );
}
