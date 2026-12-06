import Link from "next/link";
import { CheckRow, EmptyState, GlassCard, PageTitle, TabHeader } from "@/components/gua/ui";
import { requireChild } from "@/lib/auth";
import { createPublicClient } from "@/lib/supabase/server";

export const metadata = { title: "My Family" };

type Mine = { id: string; achievement_id: string; status: string; parent_feedback: string | null };

/**
 * My Family: what is waiting for a grown-up and any notes they sent back.
 * Private to this family. There is no messaging and nothing about the
 * grown-up's account is shown here.
 */
export default async function MyFamilyPage() {
  const { token } = await requireChild();
  const db = createPublicClient();
  const { data } = await db.rpc("child_submissions", { token });
  const mine = ((data ?? []) as Mine[]).filter((s) => s.status === "ready_for_review" || s.status === "more_practice" || s.status === "approved");
  const ids = [...new Set(mine.map((s) => s.achievement_id))];
  const { data: rows } = ids.length ? await db.from("achievements").select("id, title").in("id", ids) : { data: [] };
  const title = new Map(((rows ?? []) as { id: string; title: string }[]).map((a) => [a.id, a.title]));
  const waiting = mine.filter((s) => s.status === "ready_for_review");
  const notes = mine.filter((s) => s.status === "more_practice");
  const approved = mine.filter((s) => s.status === "approved").slice(0, 5);
  return (
    <div className="space-y-6">
      <PageTitle icon="family" title="My Family">Challenges you shared with your grown-up, and what they said.</PageTitle>
      {mine.length === 0 ? (
        <EmptyState icon="family" title="Nothing waiting right now" action={<Link href="/student/achievements" className="gua-btn">Try a real-world challenge</Link>}>
          When you finish a real-world challenge, send it to your grown-up. It will show here while they check it.
        </EmptyState>
      ) : (
        <div className="grid gap-6 desk:grid-cols-2">
          {notes.length > 0 && (
            <GlassCard aria-labelledby="notes-heading" className="px-5 pb-4 pt-4 desk:col-span-2">
              <TabHeader icon="family" id="notes-heading">Notes from my grown-up</TabHeader>
              <ul className="space-y-3">
                {notes.map((s) => (
                  <li key={s.id} className="rounded-2xl bg-gua-pale-yellow p-4">
                    <p className="font-extrabold">{title.get(s.achievement_id) ?? "A challenge"}</p>
                    {s.parent_feedback && <p className="mt-1 text-lg">&ldquo;{s.parent_feedback}&rdquo;</p>}
                    <Link href={`/student/achievements#challenge-${s.achievement_id}`} className="mt-2 inline-flex min-h-11 items-center font-extrabold text-gua-link underline">Practise again</Link>
                  </li>
                ))}
              </ul>
            </GlassCard>
          )}
          <GlassCard aria-labelledby="waiting-heading" className="px-5 pb-4 pt-4">
            <TabHeader icon="star" id="waiting-heading">Waiting for my grown-up</TabHeader>
            {waiting.length ? (
              <ul>{waiting.map((s) => <CheckRow key={s.id} done={false}>{title.get(s.achievement_id) ?? "A challenge"}</CheckRow>)}</ul>
            ) : (
              <p className="py-2 text-lg text-gua-academy-soft">Nothing is waiting right now.</p>
            )}
          </GlassCard>
          <GlassCard aria-labelledby="approved-heading" className="px-5 pb-4 pt-4">
            <TabHeader icon="trophy" id="approved-heading">Approved!</TabHeader>
            {approved.length ? (
              <ul>{approved.map((s) => <CheckRow key={s.id} done>{title.get(s.achievement_id) ?? "A challenge"}</CheckRow>)}</ul>
            ) : (
              <p className="py-2 text-lg text-gua-academy-soft">Approved challenges will shine here.</p>
            )}
          </GlassCard>
        </div>
      )}
      <GlassCard className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
        <p className="text-lg">Grown-ups: open the parent area with your password.</p>
        <Link href="/student/grown-up" className="gua-btn gua-btn-white gua-btn-sm">Grown-ups / sign out</Link>
      </GlassCard>
    </div>
  );
}
