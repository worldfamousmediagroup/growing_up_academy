import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { Button, Card, Container, Notice, inputClass } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { readAvatar } from "@/lib/avatars";
import type { CaregiverView } from "@/lib/caregivers";
import { createClient } from "@/lib/supabase/server";
import { reviewAsCaregiver } from "../../family-access/actions";

export const metadata = { title: "Helping" };

const HORIZON: Record<number, string> = { 7: "This week", 30: "This month" };

/** What a helper sees for one child: only the parts the parent shared. */
export default async function HelpingChildPage({ params, searchParams }: { params: Promise<{ childId: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireParent();
  const { childId } = await params;
  const { saved } = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(childId)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.rpc("caregiver_child_view", { p_child: childId });
  if (!data) notFound();
  const v = data as CaregiverView;

  return (
    <Container className="max-w-4xl space-y-6 py-10">
      <p className="text-sm"><Link href="/parent/helping" className="text-royal underline">← Children you help with</Link></p>
      <div className="flex items-center gap-4">
        <Avatar avatar={readAvatar(v.avatar)} size={88} label={v.nickname} />
        <div>
          <h1 className="text-4xl">{v.nickname}</h1>
          {v.division && <p className="text-ink-soft">{v.division}</p>}
        </div>
      </div>
      {saved === "reviewed" && <Notice tone="success">Thank you! Your review was saved.</Notice>}
      {saved === "error" && <Notice tone="error">That challenge was already reviewed or you no longer have access.</Notice>}

      {v.lessons_done !== undefined && (
        <Card className="space-y-3">
          <h2 className="text-2xl">Progress</h2>
          <dl className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-ivory p-3"><dt className="text-sm text-ink-soft">Lessons finished</dt><dd className="text-3xl font-bold">{v.lessons_done}</dd></div>
            <div className="rounded-xl bg-ivory p-3"><dt className="text-sm text-ink-soft">Badges</dt><dd className="text-3xl font-bold">{v.badges}</dd></div>
            <div className="rounded-xl bg-ivory p-3"><dt className="text-sm text-ink-soft">Challenges</dt><dd className="text-3xl font-bold">{v.challenges_done}</dd></div>
          </dl>
          {(v.recent ?? []).length > 0 && (
            <ul className="space-y-1">
              {v.recent!.map((r, i) => <li key={i}>{r.kind === "badge" ? "🏅 Earned the" : "✅ Finished"} <b>{r.title}</b>{r.kind === "badge" ? " badge" : ""}</li>)}
            </ul>
          )}
        </Card>
      )}

      {v.plan !== undefined && (
        <Card className="space-y-3">
          <h2 className="text-2xl">Learning plan</h2>
          {v.plan.length === 0 ? <p className="text-ink-soft">There is no approved plan yet.</p> : [7, 30].map((h) => {
            const items = v.plan!.filter((i) => i.horizon === h);
            return items.length > 0 && (
              <div key={h}>
                <h3 className="font-bold">{HORIZON[h]}</h3>
                <ul className="mt-1 list-disc pl-6">{items.map((i, n) => <li key={n} className={i.done ? "text-ink-soft line-through" : ""}>{i.title}</li>)}</ul>
              </div>
            );
          })}
        </Card>
      )}

      {v.waiting !== undefined && (
        <section className="space-y-3" aria-labelledby="waiting">
          <h2 id="waiting" className="text-2xl">Challenges waiting for approval</h2>
          {v.waiting.length === 0 && <p className="text-ink-soft">Nothing is waiting right now.</p>}
          {v.waiting.map((s) => (
            <Card key={s.id} className="space-y-3">
              <h3 className="text-xl">{s.title}</h3>
              {s.reflection && <blockquote className="rounded-xl bg-ivory p-4 italic">“{s.reflection}”</blockquote>}
              <form action={reviewAsCaregiver} className="space-y-3">
                <input type="hidden" name="id" value={s.id} />
                <input type="hidden" name="childId" value={v.child_id} />
                <label className="block"><span className="font-bold">A note for {v.nickname} (optional)</span>
                  <textarea name="feedback" maxLength={500} rows={2} className={`${inputClass} mt-2`} />
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button name="decision" value="approved" variant="gold">Approve</Button>
                  <Button name="decision" value="more_practice" variant="secondary">Ask for more practice</Button>
                </div>
              </form>
            </Card>
          ))}
        </section>
      )}
    </Container>
  );
}
