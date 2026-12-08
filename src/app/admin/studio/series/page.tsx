import Link from "next/link";
import { ActionMessage, Panel, Pill, StudioTitle, studioButton, studioInput, studioLabel } from "@/components/studio/ui";
import { requireStudio } from "@/lib/studio/server";
import { createSeries } from "../actions";

export const metadata = { title: "Series and episodes" };

export default async function SeriesList({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const [{ supabase: db }, notes] = await Promise.all([requireStudio(), searchParams]);
  const { data: series } = await db.from("studio_series").select("id, slug, title, description, age_min, age_max, studio_episodes(count)").order("created_at");
  return (
    <>
      <StudioTitle eyebrow="Series & Seasons" title="Series and episodes">Every animated series, its seasons and its episodes.</StudioTitle>
      <ActionMessage {...notes} />
      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-3">
          {(series ?? []).map((s) => (
            <Panel key={s.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link href={`/admin/studio/series/${s.slug}`} className="text-xl font-bold text-gua-baby hover:underline">{s.title}</Link>
                <span className="flex gap-2">
                  <Pill>Ages {s.age_min} to {s.age_max}</Pill>
                  <Pill tone="info">{(s.studio_episodes as unknown as { count: number }[])?.[0]?.count ?? 0} episodes</Pill>
                </span>
              </div>
              {s.description && <p className="mt-2 text-white/75">{s.description}</p>}
            </Panel>
          ))}
          {(series ?? []).length === 0 && <p className="text-white/70">No series yet.</p>}
        </div>
        <Panel title="New series">
          <form action={createSeries} className="space-y-3">
            <label className="block"><span className={studioLabel}>Title</span><input name="title" required minLength={2} maxLength={120} className={studioInput} /></label>
            <label className="block"><span className={studioLabel}>Web name</span><input name="slug" required pattern="[a-z0-9-]{2,60}" placeholder="e.g. the-charm-crew" className={studioInput} /></label>
            <label className="block"><span className={studioLabel}>Short description</span><textarea name="description" rows={3} maxLength={2000} className={studioInput} /></label>
            <button className={studioButton}>Create series</button>
          </form>
        </Panel>
      </div>
    </>
  );
}
