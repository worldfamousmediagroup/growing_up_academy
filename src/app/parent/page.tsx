import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { CrewCharacter } from "@/components/crew";
import { Button, ButtonLink, Card, Container, Notice } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { readAvatar } from "@/lib/avatars";
import { createClient } from "@/lib/supabase/server";
import { openChildMode } from "./actions";

export const metadata = { title: "Parent dashboard" };

export default async function ParentDashboard({ searchParams }: { searchParams: Promise<{ added?: string; deleted?: string; childMode?: string }> }) {
  const adult = await requireParent();
  const { added, deleted, childMode } = await searchParams;
  const supabase = await createClient();
  const [{ data: consent }, { data: children }, { data: progress }, { data: badges }, { data: pending }, { data: journeys }, { data: plans }, { data: helping }] = await Promise.all([
    supabase.from("consent_records").select("id").eq("household_id", adult.householdId).is("revoked_at", null).limit(1),
    supabase.from("child_profiles").select("id, nickname, birth_year, avatar, division:divisions(name)").eq("household_id", adult.householdId).order("created_at"),
    supabase.from("lesson_progress").select("child_id, status").eq("household_id", adult.householdId),
    supabase.from("badge_awards").select("child_id").eq("household_id", adult.householdId),
    supabase.from("achievement_submissions").select("id, child_id").eq("household_id", adult.householdId).eq("status", "ready_for_review"),
    supabase.from("onboarding_sessions").select("child_id").eq("household_id", adult.householdId).eq("status", "in_progress"),
    supabase.from("learning_plans").select("child_id, status").eq("household_id", adult.householdId).in("status", ["draft", "approved"]),
    supabase.rpc("caregiver_children"),
  ]);
  const helpingCount = Array.isArray(helping) ? helping.length : 0;
  // My Growth Journey: start, continue, review the draft, or open the plan.
  const journeyLabel = (id: string) => {
    if ((journeys ?? []).some((j) => j.child_id === id)) return "Continue My Growth Journey";
    const plan = (plans ?? []).find((p) => p.child_id === id && p.status === "approved") ?? (plans ?? []).find((p) => p.child_id === id);
    if (plan?.status === "draft") return "Review the learning plan";
    if (plan) return "Growth Journey";
    return "Start My Growth Journey";
  };
  const journeyHref = (id: string) => {
    if ((journeys ?? []).some((j) => j.child_id === id)) return `/parent/journey/${id}`;
    const plan = (plans ?? []).find((p) => p.child_id === id && p.status === "approved") ?? (plans ?? []).find((p) => p.child_id === id);
    if (plan?.status === "approved") return `/parent/children/${id}/journey`;
    return plan ? `/parent/journey/${id}/plan` : `/parent/journey/${id}`;
  };
  const hasConsent = (consent ?? []).length > 0;
  const count = <T extends { child_id: string }>(rows: T[] | null, id: string, filter: (r: T) => boolean = () => true) =>
    (rows ?? []).filter((r) => r.child_id === id && filter(r)).length;

  return (
    <Container className="space-y-8 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 overflow-hidden rounded-[2rem] bg-[linear-gradient(120deg,#e9f6ff,#fff7df)] px-6 pt-5 ring-1 ring-navy/5">
        <div className="flex items-end gap-4">
          <CrewCharacter slug="ms-grace" size={120} wave className="hidden sm:block" />
          <div className="pb-5">
            <p className="font-bold text-gold-deep">Welcome, {adult.displayName}</p>
            <h1 className="text-4xl">Your family&apos;s academy</h1>
            <p className="mt-1 text-ink-soft">Approve challenges, follow progress and hand the tablet over when it&apos;s learning time.</p>
          </div>
        </div>
        <div className="pb-5">
        {hasConsent && <ButtonLink href="/parent/children/new" variant="secondary">Add a child</ButtonLink>}
        </div>
      </div>

      {added && <Notice tone="success">Your child&apos;s profile is ready. Tap &quot;Open the academy&quot; to hand over the tablet.</Notice>}
      {deleted && <Notice tone="success">The profile and all of its progress were deleted.</Notice>}
      {childMode === "failed" && <Notice tone="error">We could not open the academy for that profile. Please check that consent is still on, then try again.</Notice>}

      {helpingCount > 0 && (
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <p><b>You help with {helpingCount} {helpingCount === 1 ? "child" : "children"} in another family.</b> Follow their progress and approve challenges.</p>
          <ButtonLink href="/parent/helping" variant="secondary">Children you help with</ButtonLink>
        </Card>
      )}

      {!hasConsent && helpingCount > 0 ? null : !hasConsent ? (
        <Card className="space-y-3">
          <h2 className="text-2xl">First, a quick step for your child&apos;s privacy</h2>
          <p className="text-ink-soft">Before you add a child, please read how we handle children&apos;s information and give your consent.</p>
          <ButtonLink href="/parent/consent" variant="gold">Read the notice and give consent</ButtonLink>
        </Card>
      ) : (children ?? []).length === 0 ? (
        <Card className="space-y-3">
          <h2 className="text-2xl">Add your first child</h2>
          <p className="text-ink-soft">Choose a nickname, birth year and avatar. It takes about a minute.</p>
          <ButtonLink href="/parent/children/new" variant="gold">Add a child</ButtonLink>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {(children ?? []).map((child) => {
            const waiting = count(pending, child.id);
            return (
              <Card key={child.id} className="space-y-4">
                <div className="flex items-center gap-4">
                  <Avatar avatar={readAvatar(child.avatar)} size={80} label={`${child.nickname}'s avatar`} />
                  <div>
                    <h2 className="text-2xl">{child.nickname}</h2>
                    <p className="text-ink-soft">{(child.division as unknown as { name: string } | null)?.name}</p>
                  </div>
                </div>
                <dl className="grid grid-cols-3 gap-2 text-center">
                  {[
                    ["Lessons done", count(progress, child.id, (r) => r.status === "completed")],
                    ["Badges", count(badges, child.id)],
                    ["To approve", waiting],
                  ].map(([label, value]) => (
                    <div key={label as string} className="rounded-xl bg-ivory p-3">
                      <dt className="text-sm text-ink-soft">{label}</dt>
                      <dd className="text-2xl font-bold text-royal">{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="flex flex-wrap gap-2">
                  <form action={openChildMode}>
                    <input type="hidden" name="childId" value={child.id} />
                    <Button type="submit" variant="gold">Open the academy for {child.nickname}</Button>
                  </form>
                  <ButtonLink href={journeyHref(child.id)} variant="secondary">{journeyLabel(child.id)}</ButtonLink>
                  <ButtonLink href={`/parent/children/${child.id}`} variant="secondary">Edit</ButtonLink>
                  {waiting > 0 && <ButtonLink href="/parent/achievements" variant="ghost">Review {waiting}</ButtonLink>}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["/parent/calendar", "Family calendar", "Plan real-world challenges together."],
          ["/parent/resources", "Parent resources", "Conversation starters and guides."],
          ["/parent/checklists", "Printable checklists", "Badge checklists for the fridge."],
        ].map(([href, title, text]) => (
          <Link key={href} href={href} className="rounded-2xl bg-white p-5 shadow-card ring-1 ring-navy/5 hover:ring-royal/40">
            <h3 className="text-lg">{title}</h3>
            <p className="text-ink-soft">{text}</p>
          </Link>
        ))}
      </div>
    </Container>
  );
}
