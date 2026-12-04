import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, smallButton, smallInput } from "@/components/admin-ui";
import { Notice } from "@/components/ui";
import { hasRole, requireStaff } from "@/lib/auth";
import { deepSkills, skillWording, standardSkills } from "@/lib/journey/questions";
import { loadQuestionnaire } from "@/lib/journey/server";
import { addQuestion, archiveQuestion, moveQuestion, saveWeights, setVersionStatus } from "../actions";

export const metadata = { title: "Onboarding version" };

const CHAPTERS: [string, string][] = [["about", "About the child"], ["loves", "What they love"], ["strengths", "Strengths"], ["goals", "Goals"], ["skills", "Everyday skills"], ["learning", "How they learn best"]];
const STATUS: Record<string, string> = { draft: "Draft", in_review: "In review", published: "Live", archived: "Archived", scheduled: "Scheduled" };
const WEIGHTS: [string, string][] = [["weight_priorities", "Parent priorities"], ["weight_practice", "More practice"], ["weight_readiness", "Age and readiness"], ["weight_interests", "Interests"], ["weight_engagement", "Past engagement (max 10)"]];

type Row = { id: string; key: string; kind: string; chapter: string; prompt: string; is_standard: boolean; is_sensitive: boolean; min_age: number | null; show_when: unknown; sort_order: number; archived_at: string | null; category: { key: string; letter: string; name: string } | null };

/** One questionnaire version: workflow, preview, weights and every question. */
export default async function VersionPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string; age?: string; goal?: string | string[] }> }) {
  const { supabase, roles } = await requireStaff(["content_editor", "content_reviewer"]);
  const { id } = await params;
  const sp = await searchParams;
  const { data: version } = await supabase.from("onboarding_versions").select("id, version, name, status, is_sample, notes, published_at").eq("id", id).maybeSingle();
  if (!version) notFound();
  const [{ data: rows }, { data: rules }, questionnaire] = await Promise.all([
    supabase
      .from("assessment_questions")
      .select("id, key, kind, chapter, prompt, is_standard, is_sensitive, min_age, show_when, sort_order, archived_at, category:assessment_categories(key, letter, name)")
      .eq("version_id", id)
      .order("sort_order"),
    supabase.from("recommendation_rules").select("*").eq("version_id", id).maybeSingle(),
    loadQuestionnaire(supabase, id),
  ]);
  const questions = (rows ?? []) as unknown as Row[];
  const editable = version.status === "draft" && hasRole(roles, "content_editor");
  const isReviewer = hasRole(roles, "content_reviewer");

  // Preview: which standard questions a family would see for this age and these goals.
  const age = Math.min(17, Math.max(5, Number(sp.age) || 8));
  const goals = (Array.isArray(sp.goal) ? sp.goal : sp.goal ? [sp.goal] : []).slice(0, 5);
  const ctx = { age, goals, interests: [] };
  const preview = questionnaire ? standardSkills(questionnaire.bank, ctx) : [];
  const deepCount = questionnaire ? deepSkills(questionnaire.bank, ctx).length : 0;

  const workflow = (
    <div className="flex flex-wrap gap-2">
      {version.status === "draft" && hasRole(roles, "content_editor") && <StatusButton id={id} status="in_review" label="Send for review" />}
      {version.status === "in_review" && <StatusButton id={id} status="draft" label="Back to draft" />}
      {version.status === "in_review" && isReviewer && <StatusButton id={id} status="published" label="Approve and publish" primary />}
    </div>
  );

  return (
    <>
      <p className="mb-2 text-sm"><Link href="/admin/onboarding" className="text-royal underline">← All versions</Link></p>
      <AdminTitle title={`Version ${version.version}: ${version.name}`}>
        Status: <b>{STATUS[version.status] ?? version.status}</b>. {version.is_sample && "Wording is sample text until it is reviewed by Jay or a named educator. "}
        {version.status === "published" && "This version is live. To change it, make a draft from the versions list."}
      </AdminTitle>
      {sp.saved && <div className="mb-4"><Notice tone="success">Saved.</Notice></div>}
      {sp.error && <div className="mb-4"><Notice tone="error">{sp.error.startsWith("weights-total") ? `Weights must add up to 100 (they added up to ${sp.error.split("-").pop()}).` : decodeURIComponent(sp.error).length > 20 ? decodeURIComponent(sp.error) : "That change could not be saved. Only a draft can be edited."}</Notice></div>}
      <div className="mb-6">{workflow}</div>

      <section className="mb-8 rounded-xl bg-white p-5 shadow-card" aria-labelledby="preview">
        <h2 id="preview" className="text-xl">Preview</h2>
        <p className="text-sm text-ink-soft">See which everyday-skill questions a family would get for an age and goals. Other chapters always show; sensitive areas are optional.</p>
        <form className="mt-3 flex flex-wrap items-end gap-3">
          <label className="text-sm font-bold">Child&apos;s age<input name="age" type="number" min={5} max={17} defaultValue={age} className={`${smallInput} ml-2 w-20`} /></label>
          <label className="text-sm font-bold">Goals
            <select name="goal" multiple defaultValue={goals} className={`${smallInput} ml-2 h-24`}>
              {(questionnaire?.bank.goals ?? []).map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
            </select>
          </label>
          <button className={smallButton}>Show preview</button>
        </form>
        <p className="mt-3 text-sm"><b>{preview.length}</b> standard skill questions, <b>{deepCount}</b> in the optional deeper check.</p>
        <ol className="mt-2 list-decimal space-y-1 pl-6 text-sm">
          {preview.map(({ category, skill }) => <li key={skill.key}><span className="text-ink-soft">{category.letter}.</span> {skillWording(skill, age)}</li>)}
        </ol>
      </section>

      <section id="weights" className="mb-8 rounded-xl bg-white p-5 shadow-card" aria-labelledby="weights-h">
        <h2 id="weights-h" className="text-xl">Recommendation weights</h2>
        <p className="text-sm text-ink-soft">Starting weights from the brief, not scientifically validated. They must add up to 100. Safety, consent, age and availability are always pass-or-fail rules, never weights.</p>
        {rules ? (
          <form action={saveWeights} className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <input type="hidden" name="versionId" value={id} />
            {WEIGHTS.map(([k, label]) => (
              <label key={k} className="text-sm font-bold">{label}<input name={k} type="number" min={0} max={100} defaultValue={rules[k]} disabled={!editable} className={`${smallInput} mt-1 block w-full`} /></label>
            ))}
            <label className="text-sm font-bold">Most programs in a plan<input name="max_programs" type="number" min={1} max={5} defaultValue={rules.max_programs} disabled={!editable} className={`${smallInput} mt-1 block w-full`} /></label>
            <label className="text-sm font-bold">Most lessons in week one<input name="max_lessons_7_days" type="number" min={1} max={10} defaultValue={rules.max_lessons_7_days} disabled={!editable} className={`${smallInput} mt-1 block w-full`} /></label>
            <label className="text-sm font-bold">Most challenges in 30 days<input name="max_challenges_30_days" type="number" min={1} max={20} defaultValue={rules.max_challenges_30_days} disabled={!editable} className={`${smallInput} mt-1 block w-full`} /></label>
            {editable && <div className="self-end"><button className={smallButton}>Save weights</button></div>}
          </form>
        ) : <p className="mt-2 text-sm">This version has no weights yet.</p>}
      </section>

      <section aria-labelledby="questions" className="space-y-6">
        <h2 id="questions" className="text-xl">Questions</h2>
        {CHAPTERS.map(([chapter, title]) => {
          const list = questions.filter((q) => q.chapter === chapter);
          if (list.length === 0) return null;
          return (
            <div key={chapter} className="rounded-xl bg-white shadow-card">
              <h3 className="border-b border-navy/10 px-4 py-3 text-lg">{title} <span className="text-sm text-ink-soft">({list.filter((q) => !q.archived_at).length})</span></h3>
              <ul className="divide-y divide-navy/10">
                {list.map((q) => (
                  <li key={q.id} id={`q-${q.id}`} className={`flex flex-wrap items-center gap-3 px-4 py-2 text-sm ${q.archived_at ? "opacity-50" : ""}`}>
                    <span className="flex-1">
                      {q.category && <span className="mr-1 font-bold text-ink-soft">{q.category.letter}.</span>}
                      {q.prompt}
                      <span className="ml-2 text-xs text-ink-soft">
                        {q.key} · {q.kind}{q.is_standard ? " · standard" : ""}{q.is_sensitive ? " · optional sensitive" : ""}{q.min_age ? ` · age ${q.min_age}+` : ""}{q.show_when ? " · conditional" : ""}{q.archived_at ? " · archived" : ""}
                      </span>
                    </span>
                    <Link href={`/admin/onboarding/${id}/question/${q.id}`} className="font-bold text-royal underline">{editable ? "Edit" : "View"}</Link>
                    {editable && (
                      <>
                        <form action={moveQuestion}><input type="hidden" name="id" value={q.id} /><input type="hidden" name="versionId" value={id} /><input type="hidden" name="direction" value="up" /><button aria-label={`Move ${q.key} up`} className="rounded px-2 hover:bg-navy/5">↑</button></form>
                        <form action={moveQuestion}><input type="hidden" name="id" value={q.id} /><input type="hidden" name="versionId" value={id} /><input type="hidden" name="direction" value="down" /><button aria-label={`Move ${q.key} down`} className="rounded px-2 hover:bg-navy/5">↓</button></form>
                        <form action={archiveQuestion}><input type="hidden" name="id" value={q.id} /><input type="hidden" name="versionId" value={id} /><input type="hidden" name="restore" value={q.archived_at ? "1" : "0"} /><button className="rounded px-2 text-ink-soft hover:bg-navy/5">{q.archived_at ? "Restore" : "Archive"}</button></form>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>

      {editable && (
        <section className="mt-8 rounded-xl bg-white p-5 shadow-card" aria-labelledby="add-q">
          <h2 id="add-q" className="text-xl">Add a question</h2>
          <form action={addQuestion} className="mt-3 flex flex-wrap items-end gap-3">
            <input type="hidden" name="versionId" value={id} />
            <label className="text-sm font-bold">Key<input name="key" required pattern="[a-z0-9-]{2,60}" placeholder="favorite-place" className={`${smallInput} mt-1 block`} /></label>
            <label className="text-sm font-bold">Chapter<select name="chapter" className={`${smallInput} mt-1 block`}>{CHAPTERS.map(([c, t]) => <option key={c} value={c}>{t}</option>)}</select></label>
            <label className="text-sm font-bold">Type<select name="kind" className={`${smallInput} mt-1 block`}><option value="multi">Pick several</option><option value="single">Pick one</option><option value="text">Short text</option><option value="info">Information only</option></select></label>
            <label className="grow text-sm font-bold">Question<input name="prompt" required maxLength={300} className={`${smallInput} mt-1 block w-full`} /></label>
            <button className={smallButton}>Add question</button>
          </form>
          <p className="mt-2 text-xs text-ink-soft">New questions are saved with the answers but only feed the recommender once they are mapped to objectives.</p>
        </section>
      )}
    </>
  );
}

function StatusButton({ id, status, label, primary = false }: { id: string; status: string; label: string; primary?: boolean }) {
  return (
    <form action={setVersionStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button className={primary ? smallButton : `${smallButton} bg-white text-navy ring-1 ring-navy/15 hover:bg-ivory`}>{label}</button>
    </form>
  );
}
