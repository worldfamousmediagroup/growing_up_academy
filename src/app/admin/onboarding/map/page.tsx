import Link from "next/link";
import { AdminTitle, smallButton, smallInput } from "@/components/admin-ui";
import { Notice } from "@/components/ui";
import { hasRole, requireStaff } from "@/lib/auth";
import { addMapping, removeMapping } from "../actions";

export const metadata = { title: "Objective map" };

const KINDS = ["program", "course", "lesson", "storybook", "badge", "achievement"] as const;
const KIND_LABEL: Record<string, string> = { program: "Program", course: "Course", lesson: "Lesson", storybook: "Storybook", badge: "Badge", achievement: "Achievement", goal: "Goal", skill: "Skill", strength: "Strength", interest: "Interest", activity: "Activity" };

type Mapping = { id: string; objective_key: string; target_kind: string; target_key: string; weight: number };

/** The objective map: what each learning objective points to. Shared by every version. */
export default async function MapPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string; q?: string }> }) {
  const { supabase, roles } = await requireStaff(["content_editor", "content_reviewer"]);
  const sp = await searchParams;
  const [{ data: objectives }, { data: rows }] = await Promise.all([
    supabase.from("learning_objectives").select("key, name, area").is("archived_at", null).order("area").order("key"),
    supabase.from("objective_mappings").select("id, objective_key, target_kind, target_key, weight").order("target_kind").order("target_key"),
  ]);
  const editable = hasRole(roles, "content_editor");
  const filter = (sp.q ?? "").trim().toLowerCase();
  const mappings = (rows ?? []) as Mapping[];
  const list = (objectives ?? []).filter((o) => !filter || o.key.includes(filter) || o.name.toLowerCase().includes(filter) || o.area.includes(filter));

  return (
    <>
      <p className="mb-2 text-sm"><Link href="/admin/onboarding" className="text-royal underline">← Onboarding builder</Link></p>
      <AdminTitle title="Objective map">
        Each learning objective links parent answers and goals to lessons, storybooks and badges. The map is shared by every questionnaire version, so a change here affects new plans right away.
      </AdminTitle>
      {sp.saved && <div className="mb-4"><Notice tone="success">{sp.saved === "removed" ? "Link removed." : "Link saved."}</Notice></div>}
      {sp.error && <div className="mb-4"><Notice tone="error">That link could not be saved. Check the objective and the content key.</Notice></div>}
      <form className="mb-6 flex gap-2">
        <label className="sr-only" htmlFor="map-q">Find an objective</label>
        <input id="map-q" name="q" defaultValue={sp.q ?? ""} placeholder="Find an objective, like manners" className={`${smallInput} w-72`} />
        <button className={smallButton}>Find</button>
      </form>
      <p className="mb-3 text-sm text-ink-soft">{list.length} objectives, {mappings.length} links.</p>
      <div className="space-y-4">
        {list.map((o) => {
          const links = mappings.filter((m) => m.objective_key === o.key);
          return (
            <section key={o.key} id={`o-${o.key}`} className="rounded-xl bg-white p-4 shadow-card" aria-labelledby={`o-${o.key}-h`}>
              <h2 id={`o-${o.key}-h`} className="text-lg">{o.name} <span className="text-xs font-normal text-ink-soft">{o.key} · {o.area}</span></h2>
              {links.length === 0 ? <p className="mt-1 text-sm text-ink-soft">No links yet.</p> : (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {links.map((m) => (
                    <li key={m.id} className="flex items-center gap-1 rounded-full bg-ivory px-3 py-1 text-sm">
                      <span className="text-xs font-bold text-ink-soft">{KIND_LABEL[m.target_kind] ?? m.target_kind}</span> {m.target_key}
                      {editable && (
                        <form action={removeMapping}>
                          <input type="hidden" name="id" value={m.id} />
                          <input type="hidden" name="objective" value={o.key} />
                          <button aria-label={`Remove ${m.target_kind} ${m.target_key} from ${o.key}`} className="ml-1 rounded-full px-1 text-ink-soft hover:bg-navy/10">×</button>
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {editable && (
                <form action={addMapping} className="mt-3 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="objective" value={o.key} />
                  <label className="text-xs font-bold">Type<select name="kind" className={`${smallInput} mt-1 block`}>{KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select></label>
                  <label className="text-xs font-bold">Content key<input name="key" required maxLength={200} placeholder="slug, like the-first-class" className={`${smallInput} mt-1 block w-64`} /></label>
                  <button className={smallButton}>Add link</button>
                </form>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
