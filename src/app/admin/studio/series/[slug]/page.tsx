import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionMessage, Panel, Pill, StudioTitle, studioButton, studioInput, studioLabel } from "@/components/studio/ui";
import { EPISODE_KINDS, statusLabel } from "@/lib/studio/constants";
import { requireStudio } from "@/lib/studio/server";
import { createEpisode, createSeason, updateSeries } from "../../actions";

export default async function SeriesPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const [{ supabase: db }, { slug }, notes] = await Promise.all([requireStudio(), params, searchParams]);
  const { data: s } = await db.from("studio_series").select("*").eq("slug", slug).maybeSingle();
  if (!s) notFound();
  const [{ data: seasons }, { data: episodes }, { data: characters }] = await Promise.all([
    db.from("studio_seasons").select("id, number, title, description").eq("series_id", s.id).order("number"),
    db.from("studio_episodes").select("id, title, kind, status, episode_number, season_id, target_seconds").eq("series_id", s.id).order("episode_number", { nullsFirst: false }),
    db.from("characters").select("id, name, educational_role").order("sort_order"),
  ]);
  const groups = [...(seasons ?? []).map((se) => ({ key: se.id, title: `Season ${se.number}${se.title && se.title !== `Season ${se.number}` ? `: ${se.title}` : ""}`, items: (episodes ?? []).filter((e) => e.season_id === se.id) })),
    { key: "none", title: "Specials and other videos", items: (episodes ?? []).filter((e) => !e.season_id) }].filter((g) => g.key !== "none" || g.items.length > 0);
  const field = (name: string, label: string, value: string, rows = 2, max = 1000) => (
    <label className="block"><span className={studioLabel}>{label}</span><textarea name={name} rows={rows} maxLength={max} defaultValue={value} className={studioInput} /></label>
  );
  return (
    <>
      <Link href="/admin/studio/series" className="text-sm font-bold text-gua-baby">← All series</Link>
      <StudioTitle eyebrow="Series" title={s.title}>{s.description}</StudioTitle>
      <ActionMessage {...notes} />

      <div className="grid gap-5 xl:grid-cols-[3fr_2fr]">
        <div className="space-y-5">
          {groups.map((g) => (
            <Panel key={g.key} title={g.title}>
              {g.items.length === 0 ? <p className="text-white/70">No episodes yet.</p> : (
                <ol className="divide-y divide-white/10">
                  {g.items.map((e) => (
                    <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <Link href={`/admin/studio/episodes/${e.id}`} className="font-bold text-gua-baby hover:underline">{e.episode_number ? `${e.episode_number}. ` : ""}{e.title}</Link>
                      <span className="flex gap-2"><Pill>{Math.round(e.target_seconds / 60)} min</Pill><Pill tone="info">{statusLabel(e.status)}</Pill></span>
                    </li>
                  ))}
                </ol>
              )}
            </Panel>
          ))}
          <Panel title="Add an episode or video">
            <form action={createEpisode} className="grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="seriesId" value={s.id} />
              <input type="hidden" name="slug" value={s.slug} />
              <label className="block sm:col-span-2"><span className={studioLabel}>Title</span><input name="title" required minLength={2} maxLength={160} className={studioInput} /></label>
              <label className="block"><span className={studioLabel}>Season</span>
                <select name="seasonId" className={studioInput}><option value="">No season (special, promo, test)</option>{(seasons ?? []).map((se) => <option key={se.id} value={se.id}>Season {se.number}</option>)}</select>
              </label>
              <label className="block"><span className={studioLabel}>Episode number</span><input name="episodeNumber" type="number" min={1} max={999} className={studioInput} /></label>
              <label className="block"><span className={studioLabel}>Kind</span>
                <select name="kind" className={studioInput}>{EPISODE_KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
              </label>
              <div className="flex items-end"><button className={studioButton}>Add</button></div>
            </form>
          </Panel>
          <Panel title="Add a season">
            <form action={createSeason} className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="seriesId" value={s.id} />
              <input type="hidden" name="slug" value={s.slug} />
              <label className="block w-28"><span className={studioLabel}>Number</span><input name="number" type="number" min={1} max={99} required className={studioInput} /></label>
              <label className="block flex-1"><span className={studioLabel}>Title (optional)</span><input name="title" maxLength={120} className={studioInput} /></label>
              <button className={studioButton}>Add season</button>
            </form>
          </Panel>
        </div>

        <Panel title="Series bible">
          <form action={updateSeries} className="space-y-3">
            <input type="hidden" name="id" value={s.id} />
            <input type="hidden" name="slug" value={s.slug} />
            <label className="block"><span className={studioLabel}>Series name</span><input name="title" required minLength={2} maxLength={120} defaultValue={s.title} className={studioInput} /></label>
            {field("description", "Description", s.description, 3, 2000)}
            <div className="grid grid-cols-2 gap-3">
              <label className="block"><span className={studioLabel}>Youngest age</span><input name="age_min" type="number" min={2} max={18} defaultValue={s.age_min} className={studioInput} /></label>
              <label className="block"><span className={studioLabel}>Oldest age</span><input name="age_max" type="number" min={2} max={18} defaultValue={s.age_max} className={studioInput} /></label>
            </div>
            {field("animation_style", "Animation style", s.animation_style, 4)}
            {field("educational_objectives", "Educational objectives (one per line)", (s.educational_objectives ?? []).join("\n"), 5, 4000)}
            {field("theme_song_notes", "Theme song", s.theme_song_notes)}
            {field("opening_notes", "Opening sequence", s.opening_notes)}
            {field("closing_notes", "Closing sequence", s.closing_notes)}
            {field("production_guidelines", "Production guidelines", s.production_guidelines, 6, 4000)}
            <fieldset>
              <legend className={studioLabel}>Character cast</legend>
              <div className="mt-1 grid grid-cols-2 gap-1">
                {(characters ?? []).map((c) => (
                  <label key={c.id} className="flex min-h-10 items-center gap-2 text-sm text-white/85">
                    <input type="checkbox" name="cast" value={c.id} defaultChecked={(s.cast_character_ids ?? []).includes(c.id)} className="size-4 accent-gua-baby" />
                    {c.name}
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="text-xs text-white/60">The series logo and theme song files are added in the Asset Library once they exist.</p>
            <button className={studioButton}>Save series</button>
          </form>
        </Panel>
      </div>
    </>
  );
}
