import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, Card, Container, Notice } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { progressLine, TEMPLATES, type RoutineStep } from "@/lib/routines";
import { createClient } from "@/lib/supabase/server";
import { addRoutineFromTemplate, deleteRoutine, pickStory, setRoutineActive, unpickStory } from "../../../routine-actions";

export const metadata = { title: "Routines and stories" };

const SAVED: Record<string, string> = {
  routine: "Saved. It shows in child mode the next time a page opens.",
  deleted: "Removed.",
  story: "Story list updated.",
};
const ERRORS: Record<string, string> = {
  template: "Please choose one of the starting points.",
  limit: "We could not add that. Each child can have up to 20 routines and boards.",
  story: "We could not update that story. Please try again.",
  save: "We could not save that. Please try again.",
};

/** Today and yesterday in UTC: a family's "today" can be either. */
function recentDays() {
  const now = new Date();
  return { today: now.toISOString().slice(0, 10), since: new Date(now.getTime() - 86400000).toISOString().slice(0, 10) };
}

export default async function RoutinesPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const adult = await requireParent();
  const [{ id }, { saved, error }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: child } = await supabase.from("child_profiles").select("id, nickname").eq("id", id).eq("household_id", adult.householdId).maybeSingle();
  if (!child) notFound();
  const { today, since } = recentDays();
  const [{ data: routines }, { data: checks }, { data: stories }, { data: picks }] = await Promise.all([
    supabase.from("routines").select("id, kind, title, steps, is_active").eq("child_id", child.id).order("sort_order").order("created_at"),
    supabase.from("routine_checks").select("routine_id, step, day").eq("child_id", child.id).gte("day", since),
    supabase.from("lessons").select("id, title, summary, free_preview, course:courses!inner(program:programs!inner(name, collection))").eq("kind", "story").eq("courses.programs.collection", "every_ability").order("title"),
    supabase.from("story_picks").select("lesson_id, note").eq("child_id", child.id),
  ]);
  const name = child.nickname;
  const hidden = <input type="hidden" name="childId" value={child.id} />;
  const picked = new Map((picks ?? []).map((p) => [p.lesson_id, p.note]));
  // Most recent day with ticks (the family's "today" may be a day off UTC).
  const doneFor = (rid: string) => {
    const rows = (checks ?? []).filter((c) => c.routine_id === rid);
    const latest = rows.reduce((d, c) => (c.day > d ? c.day : d), "");
    return { count: rows.filter((c) => c.day === latest).length, day: latest };
  };

  return (
    <Container className="max-w-4xl space-y-6 py-10">
      <Link href={`/parent/children/${child.id}`} className="font-bold text-royal">← {name}&apos;s profile</Link>
      <div className="space-y-2">
        <p className="text-sm font-bold uppercase tracking-wide text-royal">Every Ability · Different Abilities. Endless Possibilities.</p>
        <h1 className="text-4xl">{name}&apos;s routines and stories</h1>
        <p className="text-lg text-ink-soft">
          Picture routines and First–Then boards make the day predictable. {name} sees them under <b>My routines</b> in child mode and can tick each step.
          Any help {name} needs still counts.
        </p>
      </div>
      {saved && SAVED[saved] && <Notice tone="success">{SAVED[saved]}</Notice>}
      {error && ERRORS[error] && <Notice tone="error">{ERRORS[error]}</Notice>}

      <Card className="space-y-4">
        <h2 className="text-2xl">Routines and boards</h2>
        {(routines ?? []).length === 0 && <p className="text-ink-soft">None yet. Start from one below.</p>}
        <ul className="space-y-3">
          {(routines ?? []).map((r) => {
            const steps = (r.steps ?? []) as RoutineStep[];
            const d = doneFor(r.id);
            return (
              <li key={r.id} className={`space-y-3 rounded-2xl p-4 ring-2 ${r.is_active ? "bg-white ring-sky/30" : "bg-ivory ring-navy/10"}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xl font-bold text-navy">{r.title} {r.kind === "first_then" && <span className="rounded-full bg-sun/30 px-2 py-0.5 text-xs">First–Then</span>} {!r.is_active && <span className="text-sm text-ink-soft">(hidden from {name})</span>}</h3>
                  {d.count > 0 && <p className="text-sm font-bold text-green-900">{d.day === today ? "Today" : "Latest"}: {progressLine(d.count, steps.length)}</p>}
                </div>
                <p className="text-2xl" aria-label={steps.map((s) => s.label).join(", ")}>{steps.map((s) => s.icon).join(" ")}</p>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/parent/children/${child.id}/routines/${r.id}`} className="rounded-full bg-royal px-4 py-2 font-bold text-white">Edit</Link>
                  <Link href={`/parent/children/${child.id}/routines/${r.id}/print`} className="rounded-full bg-sky/15 px-4 py-2 font-bold text-navy">Print</Link>
                  <form action={setRoutineActive}>{hidden}<input type="hidden" name="routineId" value={r.id} /><input type="hidden" name="active" value={String(!r.is_active)} />
                    <Button variant="secondary">{r.is_active ? `Hide from ${name}` : `Show to ${name}`}</Button></form>
                  <form action={deleteRoutine}>{hidden}<input type="hidden" name="routineId" value={r.id} /><Button variant="secondary">Remove</Button></form>
                </div>
              </li>
            );
          })}
        </ul>
        <h3 className="pt-2 text-xl">Start from</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {TEMPLATES.map((t) => (
            <form key={t.slug} action={addRoutineFromTemplate}>
              {hidden}
              <input type="hidden" name="template" value={t.slug} />
              <button className="flex min-h-20 w-full flex-col items-start rounded-2xl bg-white p-4 text-left ring-2 ring-navy/10 hover:bg-sky/10">
                <span className="font-bold text-navy">{t.title}</span>
                <span className="text-xl" aria-hidden="true">{t.steps.map((s) => s.icon).join(" ")}</span>
              </button>
            </form>
          ))}
          <Link href={`/parent/children/${child.id}/routines/new`} className="flex min-h-20 items-center rounded-2xl bg-white p-4 font-bold text-navy ring-2 ring-navy/10 hover:bg-sky/10">+ Build your own from a blank page</Link>
        </div>
      </Card>

      <Card id="stories" className="space-y-4">
        <h2 className="text-2xl">Social stories for what&apos;s coming up</h2>
        <p className="text-ink-soft">Pick a story before a new experience, like a dentist visit or a party. It shows at the top of {name}&apos;s social stories. Draft stories, pending educational review.</p>
        <ul className="space-y-3">
          {(stories ?? []).map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-ivory p-4">
              <div className="min-w-48 flex-1">
                <p className="font-bold">{s.title} <span className="ml-1 rounded-full bg-white px-2 py-0.5 text-xs font-bold text-ink-soft">{s.free_preview ? "Free on every plan" : "Premium"}</span></p>
                <p className="text-sm text-ink-soft">{s.summary}</p>
                {picked.has(s.id) && <p className="text-sm font-bold text-green-900">Picked{picked.get(s.id) ? `: ${picked.get(s.id)}` : ""}</p>}
              </div>
              {picked.has(s.id) ? (
                <form action={unpickStory}>{hidden}<input type="hidden" name="lessonId" value={s.id} /><Button variant="secondary">Remove from list</Button></form>
              ) : (
                <form action={pickStory} className="flex flex-wrap items-center gap-2">
                  {hidden}
                  <input type="hidden" name="lessonId" value={s.id} />
                  <input name="note" maxLength={80} placeholder="Note, e.g. Friday" aria-label={`Note for ${s.title}`} className="min-h-11 w-40 rounded-xl border border-navy/20 bg-white px-3" />
                  <Button variant="gold">Pick</Button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </Container>
  );
}
