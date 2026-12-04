import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, smallButton, smallInput } from "@/components/admin-ui";
import { Notice } from "@/components/ui";
import { hasRole, requireStaff } from "@/lib/auth";
import { saveQuestion } from "../../../actions";

export const metadata = { title: "Edit onboarding question" };

const ERRORS: Record<string, string> = {
  json: "The answer choices or the condition are not valid JSON. Check the commas and quotes.",
  invalid: "Something is missing or too long. Every choice needs a value and a label, and ages must be 3 to 21.",
  locked: "Only a draft version can be edited.",
};

/** Edit one question of a draft version. Live and in-review versions are read-only. */
export default async function QuestionPage({ params, searchParams }: { params: Promise<{ id: string; qid: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { supabase, roles } = await requireStaff(["content_editor", "content_reviewer"]);
  const { id, qid } = await params;
  const sp = await searchParams;
  const [{ data: version }, { data: q }, { data: objectives }] = await Promise.all([
    supabase.from("onboarding_versions").select("id, version, name, status").eq("id", id).maybeSingle(),
    supabase
      .from("assessment_questions")
      .select("id, key, kind, chapter, prompt, prompt_older, options, objectives, is_standard, is_optional, is_sensitive, min_age, max_age, show_when, archived_at")
      .eq("id", qid)
      .eq("version_id", id)
      .maybeSingle(),
    supabase.from("learning_objectives").select("key, name").is("archived_at", null).order("key"),
  ]);
  if (!version || !q) notFound();
  const editable = version.status === "draft" && hasRole(roles, "content_editor");
  const known = new Set((objectives ?? []).map((o) => o.key));
  const unknown = (q.objectives as string[]).filter((k) => !known.has(k));

  return (
    <>
      <p className="mb-2 text-sm"><Link href={`/admin/onboarding/${id}#q-${q.id}`} className="text-royal underline">← Version {version.version}: {version.name}</Link></p>
      <AdminTitle title={`Question: ${q.key}`}>
        {q.kind} question in the {q.chapter} chapter.{" "}
        {editable ? "Changes apply to this draft only. Families see them after the draft is reviewed and published." : "This version is not a draft, so the question is read-only."}
      </AdminTitle>
      {sp.saved && <div className="mb-4"><Notice tone="success">{sp.saved === "new" ? "Question added. Fill in the answer choices below." : "Saved."}</Notice></div>}
      {sp.error && <div className="mb-4"><Notice tone="error">{ERRORS[sp.error] ?? "That change could not be saved."}</Notice></div>}

      <form action={saveQuestion} className="max-w-3xl space-y-4 rounded-xl bg-white p-5 shadow-card">
        <input type="hidden" name="id" value={q.id} />
        <input type="hidden" name="versionId" value={id} />
        <fieldset disabled={!editable} className="space-y-4">
          <label className="block text-sm font-bold">Question for parents
            <textarea name="prompt" required maxLength={300} rows={2} defaultValue={q.prompt} className={`${smallInput} mt-1 block w-full`} />
          </label>
          <label className="block text-sm font-bold">Wording for older children (optional)
            <textarea name="prompt_older" maxLength={300} rows={2} defaultValue={q.prompt_older ?? ""} className={`${smallInput} mt-1 block w-full`} />
          </label>
          <label className="block text-sm font-bold">Answer choices (JSON)
            <span className="block text-xs font-normal text-ink-soft">A list like [{"{"}&quot;value&quot;: &quot;reading&quot;, &quot;label&quot;: &quot;Reading&quot;{"}"}]. Values are saved with answers, so avoid changing a value families may already have picked.</span>
            <textarea name="options" rows={10} defaultValue={JSON.stringify(q.options ?? [], null, 2)} className={`${smallInput} mt-1 block w-full font-mono text-xs`} />
          </label>
          <label className="block text-sm font-bold">Learning objectives (comma separated)
            <input name="objectives" defaultValue={(q.objectives as string[]).join(", ")} className={`${smallInput} mt-1 block w-full`} />
            {unknown.length > 0 && <span className="mt-1 block text-xs font-normal text-red-700">Not on the objective map yet: {unknown.join(", ")}. They are ignored by the recommender until added.</span>}
          </label>
          <div className="flex flex-wrap gap-6 text-sm font-bold">
            <label className="flex items-center gap-2"><input type="checkbox" name="is_standard" defaultChecked={q.is_standard} /> In the standard flow</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="is_optional" defaultChecked={q.is_optional} /> Parents may skip</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="is_sensitive" defaultChecked={q.is_sensitive} /> Sensitive (always optional, explained)</label>
          </div>
          <div className="flex flex-wrap gap-4">
            <label className="text-sm font-bold">Youngest age<input name="min_age" type="number" min={3} max={21} defaultValue={q.min_age ?? ""} className={`${smallInput} mt-1 block w-24`} /></label>
            <label className="text-sm font-bold">Oldest age<input name="max_age" type="number" min={3} max={21} defaultValue={q.max_age ?? ""} className={`${smallInput} mt-1 block w-24`} /></label>
          </div>
          <label className="block text-sm font-bold">Show only when (JSON, optional)
            <span className="block text-xs font-normal text-ink-soft">For example {"{"}&quot;any&quot;: [{"{"}&quot;goal&quot;: &quot;manners&quot;{"}"}, {"{"}&quot;min_age&quot;: 10{"}"}]{"}"}. Use &quot;any&quot; for one of, &quot;all&quot; for every one. Leave empty to always show.</span>
            <textarea name="show_when" rows={3} defaultValue={q.show_when ? JSON.stringify(q.show_when, null, 2) : ""} className={`${smallInput} mt-1 block w-full font-mono text-xs`} />
          </label>
        </fieldset>
        {editable && <button className={smallButton}>Save question</button>}
      </form>
      <p className="mt-4 text-sm"><Link href="/admin/onboarding/map" className="text-royal underline">Open the objective map</Link> to see which lessons, books and badges each objective points to.</p>
    </>
  );
}
