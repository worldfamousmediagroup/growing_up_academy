import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ActionMessage, Panel, Pill, StudioTitle, studioButton, studioButtonQuiet, studioInput, studioLabel } from "@/components/studio/ui";
import { EPISODE_KINDS, EPISODE_STATUSES, dollars, statusLabel } from "@/lib/studio/constants";
import { requireStudio } from "@/lib/studio/server";
import { updateEpisode } from "../../actions";

/** The parts of an episode the master prompt lists, and the phase that builds each one. */
const PARTS: [string, string][] = [
  ["Script", "Phase 3"], ["Storyboard and shot list", "Phase 3"], ["Voice tracks", "Phase 5"], ["Scenes", "Phase 5"],
  ["Music and sound", "Phase 7"], ["Captions", "Phase 7"], ["Rendered video", "Phase 7"], ["Thumbnail", "Phase 9"], ["Publishing", "Phase 9"],
];

export default async function EpisodePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const [{ supabase: db, isOwner }, { id }, notes] = await Promise.all([requireStudio(), params, searchParams]);
  if (!z.string().uuid().safeParse(id).success) notFound();
  const { data: e } = await db.from("studio_episodes").select("*, studio_series(slug, title), studio_seasons(number)").eq("id", id).maybeSingle();
  if (!e) notFound();
  const [{ data: programs }, { data: lessons }, { data: characters }, { data: costs }] = await Promise.all([
    db.from("programs").select("id, name").order("sort_order"),
    e.program_id ? db.from("lessons").select("id, title, courses!inner(program_id, sort_order), sort_order").eq("courses.program_id", e.program_id).order("sort_order") : Promise.resolve({ data: [] as { id: string; title: string }[] }),
    db.from("characters").select("id, name").order("sort_order"),
    db.from("studio_cost_ledger").select("amount_cents").eq("episode_id", id),
  ]);
  const spent = (costs ?? []).reduce((t, c) => t + c.amount_cents, 0);
  const series = e.studio_series as { slug: string; title: string } | null;
  const season = e.studio_seasons as { number: number } | null;
  return (
    <>
      {series && <Link href={`/admin/studio/series/${series.slug}`} className="text-sm font-bold text-gua-baby">← {series.title}</Link>}
      <StudioTitle eyebrow={season ? `Season ${season.number}${e.episode_number ? `, episode ${e.episode_number}` : ""}` : "Episode"} title={e.title} />
      <ActionMessage {...notes} />
      <div className="grid gap-5 xl:grid-cols-[3fr_2fr]">
        <Panel title="Episode details">
          <form action={updateEpisode} className="grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="id" value={e.id} />
            <label className="block sm:col-span-2"><span className={studioLabel}>Title</span><input name="title" required minLength={2} maxLength={160} defaultValue={e.title} className={studioInput} /></label>
            <label className="block"><span className={studioLabel}>Production status</span>
              <select name="status" defaultValue={e.status} className={studioInput}>
                {EPISODE_STATUSES.map(([k, l]) => (
                  <option key={k} value={k} disabled={k !== e.status && (k === "published" || (!isOwner && (k === "final_approval" || k === "ready_to_publish")))}>
                    {l}{k === "published" ? " (Publishing Center only)" : !isOwner && (k === "final_approval" || k === "ready_to_publish") ? " (owner only)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="block"><span className={studioLabel}>Kind</span>
              <select name="kind" defaultValue={e.kind} className={studioInput}>{EPISODE_KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            </label>
            <label className="block sm:col-span-2"><span className={studioLabel}>Synopsis</span><textarea name="synopsis" rows={5} maxLength={4000} defaultValue={e.synopsis} className={studioInput} /></label>
            <label className="block"><span className={studioLabel}>Educational program</span>
              <select name="program_id" defaultValue={e.program_id ?? ""} className={studioInput}><option value="">Not set</option>{(programs ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            </label>
            <label className="block"><span className={studioLabel}>Lesson</span>
              <select name="lesson_id" defaultValue={e.lesson_id ?? ""} className={studioInput} disabled={!e.program_id}>
                <option value="">{e.program_id ? "Not set" : "Choose a program and save first"}</option>
                {(lessons ?? []).map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
              </select>
            </label>
            <label className="block"><span className={studioLabel}>Educational topic</span><input name="educational_topic" maxLength={300} defaultValue={e.educational_topic} className={studioInput} /></label>
            <label className="block"><span className={studioLabel}>Target length (seconds)</span><input name="target_seconds" type="number" min={5} max={3600} defaultValue={e.target_seconds} className={studioInput} /></label>
            <label className="block sm:col-span-2"><span className={studioLabel}>Educational objectives (one per line)</span><textarea name="educational_objectives" rows={4} defaultValue={(e.educational_objectives ?? []).join("\n")} className={studioInput} /></label>
            <label className="block"><span className={studioLabel}>Environment</span><input name="environment" maxLength={300} defaultValue={e.environment} className={studioInput} /></label>
            <label className="block"><span className={studioLabel}>Episode budget in dollars (empty = series limits only)</span><input name="budget" type="number" min={0} step="0.01" defaultValue={e.budget_cents != null ? (e.budget_cents / 100).toFixed(2) : ""} className={studioInput} /></label>
            <fieldset className="sm:col-span-2">
              <legend className={studioLabel}>Character cast</legend>
              <div className="mt-1 grid grid-cols-2 gap-1 sm:grid-cols-3">
                {(characters ?? []).map((c) => (
                  <label key={c.id} className="flex min-h-10 items-center gap-2 text-sm text-white/85">
                    <input type="checkbox" name="cast" value={c.id} defaultChecked={(e.cast_character_ids ?? []).includes(c.id)} className="size-4 accent-gua-baby" />{c.name}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="block sm:col-span-2"><span className={studioLabel}>Production notes</span><textarea name="notes" rows={3} maxLength={4000} defaultValue={e.notes} className={studioInput} /></label>
            <div className="sm:col-span-2"><button className={studioButton}>Save episode</button></div>
          </form>
        </Panel>

        <div className="space-y-5">
          <Panel title="Production">
            <p className="text-white/80">Stage: <Pill tone="info">{statusLabel(e.status)}</Pill></p>
            <p className="mt-2 text-white/80">Spent on this episode: <span className="font-bold text-gua-sun">{dollars(spent)}</span>{e.budget_cents != null && <> of {dollars(e.budget_cents)}</>}</p>
            <Link href={`/admin/studio/director?episode=${e.id}`} className={`${studioButtonQuiet} mt-4`}>Work on it with the AI Director</Link>
          </Panel>
          <Panel title="Episode parts">
            <ul className="space-y-2 text-sm">
              {PARTS.map(([part, phase]) => (
                <li key={part} className="flex items-center justify-between gap-2"><span className="text-white/85">{part}</span><Pill>Arrives in {phase}</Pill></li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
