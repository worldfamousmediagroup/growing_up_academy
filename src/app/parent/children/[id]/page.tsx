import Link from "next/link";
import { notFound } from "next/navigation";
import { ChildForm, DeleteChildForm } from "@/components/parent-forms";
import { Card, Container } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { readAvatar } from "@/lib/avatars";
import { createClient } from "@/lib/supabase/server";
import { birthYears } from "@/lib/divisions";
import { isFlagOn } from "@/lib/catalog";
import { cookies } from "next/headers";
import { KidSignInSetup, type KidSignInEvent } from "@/components/kid-sign-in-setup";
import { FAMILY_COOKIE } from "@/lib/kid-pictures";

export const metadata = { title: "Edit child profile" };

export default async function EditChildPage({ params }: { params: Promise<{ id: string }> }) {
  const adult = await requireParent();
  const { id } = await params;
  const supabase = await createClient();
  const { data: child } = await supabase
    .from("child_profiles")
    .select("id, nickname, birth_year, avatar, interests")
    .eq("id", id)
    .eq("household_id", adult.householdId)
    .maybeSingle();
  if (!child) notFound();
  const [{ data: reading }, { data: games }, worldOpen, { data: kidState }, { data: familyCode }, { data: kidEvents }, store] = await Promise.all([
    supabase.from("storybook_progress").select("page_number, pages_total, finished_at, storybook:storybooks(title)").eq("child_id", child.id),
    supabase.from("activity_results").select("solved, attempts").eq("child_id", child.id),
    isFlagOn("academy_world"),
    supabase.rpc("child_kid_sign_in_state", { child: child.id }),
    supabase.rpc("household_family_code", { renew: false }),
    supabase.from("child_sign_in_events").select("created_at, succeeded, locked").eq("child_id", child.id).order("created_at", { ascending: false }).limit(6),
    cookies(),
  ]);
  const kid = (kidState ?? {}) as { enabled?: boolean; has_code?: boolean; locked_until?: string | null };
  const solvedGames = (games ?? []).filter((g) => g.solved).length;
  return (
    <Container className="max-w-4xl space-y-6 py-10">
      <h1 className="text-4xl">{child.nickname}&apos;s profile</h1>
      <Card id="kid-sign-in" className="space-y-3">
        <div>
          <h2 className="text-2xl">Kid sign-in</h2>
          <p className="text-ink-soft">
            Let {child.nickname} sign in on their own with your family code and 4 secret pictures. They only see their lessons, and everything they do shows up here.
          </p>
        </div>
        <KidSignInSetup
          childId={child.id}
          nickname={child.nickname}
          enabled={!!kid.enabled}
          hasCode={!!kid.has_code}
          lockedUntil={kid.locked_until ?? null}
          familyCode={typeof familyCode === "string" ? familyCode : ""}
          rememberedHere={store.get(FAMILY_COOKIE)?.value === familyCode}
          events={(kidEvents ?? []) as KidSignInEvent[]}
        />
      </Card>
      <Card className="flex flex-wrap items-center justify-between gap-4 bg-sky/10">
        <div>
          <h2 className="text-2xl">How {child.nickname} learns best</h2>
          <p className="text-ink-soft">Reading, sound, comfort and support settings, plus personal goals. Free on every plan.</p>
        </div>
        <Link href={`/parent/children/${child.id}/learning`} className="rounded-full bg-royal px-5 py-3 font-bold text-white">Learning settings</Link>
      </Card>
      <Card className="flex flex-wrap items-center justify-between gap-4 bg-sun/10">
        <div>
          <h2 className="text-2xl">Routines, stories and talk boards</h2>
          <p className="text-ink-soft">Picture routines, First–Then boards, stories to read before something new, and picture boards for saying things.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/parent/children/${child.id}/routines`} className="rounded-full bg-royal px-5 py-3 font-bold text-white">Routines and stories</Link>
          <Link href={`/parent/children/${child.id}/talk-boards`} className="rounded-full bg-royal px-5 py-3 font-bold text-white">Talk boards</Link>
          <Link href={`/parent/children/${child.id}/printables`} className="rounded-full bg-sky/15 px-5 py-3 font-bold text-navy">Printables</Link>
        </div>
      </Card>
      <Card className="flex flex-wrap items-center justify-between gap-4 bg-sun/15">
        <div>
          <h2 className="text-2xl">Growth Journey</h2>
          <p className="text-ink-soft">{child.nickname}&apos;s learning plan, this week&apos;s calendar, goals and progress.</p>
        </div>
        <Link href={`/parent/children/${child.id}/journey`} className="rounded-full bg-royal px-5 py-3 font-bold text-white">Open Growth Journey</Link>
      </Card>
      {worldOpen && (
        <Card className="flex flex-wrap items-center justify-between gap-4 bg-sky/10">
          <div>
            <h2 className="text-2xl">Academy World</h2>
            <p className="text-ink-soft">The optional 3D world: turn it on or off and see {child.nickname}&apos;s adventures.</p>
          </div>
          <Link href={`/parent/children/${child.id}/world`} className="rounded-full bg-royal px-5 py-3 font-bold text-white">Academy World</Link>
        </Card>
      )}
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl">Reading and quiz games</h2>
          <Link href={`/parent/children/${child.id}/reading`} className="rounded-full bg-royal px-5 py-3 font-bold text-white">Open reading report</Link>
        </div>
        {(reading ?? []).length === 0 ? (
          <p className="text-ink-soft">{child.nickname} has not opened a storybook yet.</p>
        ) : (
          <ul className="space-y-1">
            {(reading ?? []).map((r) => {
              const title = (r.storybook as unknown as { title: string } | null)?.title ?? "A book";
              return (
                <li key={title}>
                  <b>{title}</b>: {r.finished_at ? "finished" : `page ${r.page_number} of ${r.pages_total}`}
                </li>
              );
            })}
          </ul>
        )}
        <p className="text-ink-soft">Quiz games finished: {solvedGames}. Retries are encouraged and never count against your child.</p>
      </Card>
      <Card><ChildForm years={birthYears()} child={{ ...child, avatar: readAvatar(child.avatar) }} /></Card>
      <Card className="space-y-3 ring-red-200">
        <h2 className="text-2xl">Delete this profile</h2>
        <p className="text-ink-soft">This permanently deletes {child.nickname}&apos;s profile, progress, challenges and badges. It cannot be undone.</p>
        <DeleteChildForm id={child.id} nickname={child.nickname} />
      </Card>
    </Container>
  );
}
