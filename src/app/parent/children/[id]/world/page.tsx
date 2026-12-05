import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, Card, Container, Notice } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { isFlagOn } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";
import { MISSIONS } from "@/world/missions";
import { setWorldAllowed } from "../../../world-actions";

export const metadata = { title: "Academy World" };

type Progress = { next_step: number; times_completed: number; first_completed_at: string | null; reflection: string | null; mission: { slug: string } | null };

/**
 * Academy World for one child: whether 3D is allowed, and what they practiced.
 * Missions are practice; the parent-verified challenges are what show a skill.
 */
export default async function ChildWorldPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const adult = await requireParent();
  const { id } = await params;
  const { saved, error } = await searchParams;
  const supabase = await createClient();
  const { data: child } = await supabase.from("child_profiles").select("id, nickname").eq("id", id).eq("household_id", adult.householdId).maybeSingle();
  if (!child) notFound();
  const [open, { data: pref }, { data: rows }] = await Promise.all([
    isFlagOn("academy_world"),
    supabase.from("world_preferences").select("enabled").eq("child_id", child.id).maybeSingle(),
    supabase.from("world_mission_progress").select("next_step, times_completed, first_completed_at, reflection, mission:world_missions(slug)").eq("child_id", child.id),
  ]);
  const allowed = pref?.enabled ?? true;
  const progress = (rows ?? []) as unknown as Progress[];

  return (
    <Container className="max-w-3xl space-y-6 py-10">
      <Link href={`/parent/children/${child.id}`} className="font-bold text-royal underline">← {child.nickname}&apos;s profile</Link>
      <h1 className="text-4xl">Academy World for {child.nickname}</h1>
      <p className="text-lg text-ink-soft">
        Academy World is an optional 3D place to practice what {child.nickname} learns in Classic Learning. It has no chat, no other players and no purchases.
        Every adventure can also be played as picture cards, with no 3D.
      </p>
      {saved && <Notice tone="success">Saved. It applies the next time {child.nickname} opens the academy.</Notice>}
      {error && <Notice tone="error">We could not save that. Please try again.</Notice>}
      {!open && <Notice tone="info">Academy World is still being built and is not open to children yet.</Notice>}

      <Card className="space-y-3">
        <h2 className="text-2xl">3D world</h2>
        <form action={setWorldAllowed} className="space-y-3">
          <input type="hidden" name="childId" value={child.id} />
          <label className="flex min-h-12 items-start gap-3">
            <input type="checkbox" name="enabled" defaultChecked={allowed} className="mt-1 size-6 shrink-0 accent-royal" />
            <span>
              <span className="font-bold">Let {child.nickname} use the 3D world</span>
              <span className="block text-sm text-ink-soft">When this is off, adventures open as picture cards instead. Comfort choices (less movement, a still camera, bigger buttons) come from {child.nickname}&apos;s learning settings.</span>
            </span>
          </label>
          <Button type="submit">Save</Button>
        </form>
        <p className="text-sm text-ink-soft">
          <Link className="font-bold text-royal underline" href={`/parent/children/${child.id}/learning`}>Learning settings</Link> control motion, sound, button size and guidance in the world too.
        </p>
      </Card>

      <section className="space-y-3">
        <h2 className="text-2xl">Adventures</h2>
        {Object.values(MISSIONS).map((m) => {
          const p = progress.find((r) => r.mission?.slug === m.slug);
          const reflect = m.steps.find((s) => s.type === "reflect");
          const pick = reflect && reflect.type === "reflect" ? reflect.choices.find((c) => c.id === p?.reflection)?.text : undefined;
          const status = !p
            ? "Not started yet."
            : p.times_completed > 0
              ? `Finished ${p.times_completed === 1 ? "once" : `${p.times_completed} times`}${p.first_completed_at ? `, first on ${new Date(p.first_completed_at).toLocaleDateString("en-US", { month: "long", day: "numeric" })}` : ""}. Earned the ${m.reward.title}.`
              : `In progress: step ${p.next_step + 1} of ${m.steps.length}.`;
          return (
            <Card key={m.slug} className="space-y-2" data-testid={`world-mission-${m.slug}`}>
              <h3 className="text-xl"><span aria-hidden="true">{m.reward.icon} </span>{m.title}</h3>
              <p><b>Status:</b> {status}</p>
              <p><b>What {child.nickname} practices:</b> {m.objective}</p>
              {pick && <p><b>Who {child.nickname} wants to thank:</b> {pick}</p>}
              <p><b>Try at home:</b> {m.parent_follow_up}</p>
              <p className="text-sm text-ink-soft">
                Finishing an adventure is practice. The Dining badge challenges, which you check and approve, show the real skill. Draft wording, to be reviewed by an educator before launch.
              </p>
            </Card>
          );
        })}
      </section>
    </Container>
  );
}
