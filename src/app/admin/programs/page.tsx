import Link from "next/link";
import { AdminTitle, smallButton, smallInput } from "@/components/admin-ui";
import { StatusPill } from "@/components/ui";
import { requireStaff } from "@/lib/auth";
import { CONTENT_STATUSES } from "@/lib/content";
import { updateProgram } from "../actions";

export const metadata = { title: "Curriculum" };

export default async function ProgramsAdmin() {
  const { supabase } = await requireStaff(["content_editor", "content_reviewer"]);
  const { data: programs } = await supabase.from("programs").select("id, slug, name, summary, status, release_state, requires_premium").order("sort_order");
  return (
    <>
      <AdminTitle title="Curriculum">Programs, their release state on campus, and their courses and lessons. Only reviewers can publish.</AdminTitle>
      <ul className="space-y-3">
        {(programs ?? []).map((p) => (
          <li key={p.id} className="rounded-xl bg-white p-4 shadow-card">
            <form action={updateProgram} className="grid gap-3 lg:grid-cols-[1fr_2fr_auto_auto_auto_auto] lg:items-center">
              <input type="hidden" name="id" value={p.id} />
              <div>
                <Link href={`/admin/programs/${p.slug}`} className="font-bold text-royal underline">{p.name}</Link>
                <div className="mt-1 flex gap-1"><StatusPill status={p.status} /><StatusPill status={p.release_state} /></div>
              </div>
              <input name="summary" defaultValue={p.summary} aria-label="Summary" className={smallInput} />
              <select name="release_state" defaultValue={p.release_state} aria-label="Release state" className={smallInput}>
                <option value="available">Available</option>
                <option value="coming_later">Coming later</option>
                <option value="hidden">Hidden</option>
              </select>
              <select name="status" defaultValue={p.status} aria-label="Status" className={smallInput}>
                {CONTENT_STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
              </select>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="requires_premium" defaultChecked={p.requires_premium} /> Premium</label>
              <button className={smallButton}>Save</button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
