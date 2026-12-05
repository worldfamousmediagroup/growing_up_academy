import Link from "next/link";
import { AdminTitle, smallButton, smallInput } from "@/components/admin-ui";
import { StatusPill } from "@/components/ui";
import { hasRole, requireStaff } from "@/lib/auth";
import { updateCharacterApproval } from "../actions";

export const metadata = { title: "Characters" };

export default async function CharactersAdmin() {
  const { supabase, roles } = await requireStaff(["content_editor", "content_reviewer"]);
  const { data } = await supabase.from("characters").select("id, name, age, role, educational_role, growth_area, signature_color, appearance_state").order("sort_order");
  return (
    <>
      <AdminTitle title="Character bible">The Charm Crew. A character&apos;s appearance is used in artwork only after the owner approves it.</AdminTitle>
      <p className="mb-4"><Link href="/admin/characters/every-ability" className="font-bold text-royal">See the six draft Every Ability Crew characters →</Link></p>
      <ul className="grid gap-3 md:grid-cols-2">
        {(data ?? []).map((c) => (
          <li key={c.id} className="rounded-xl bg-white p-4 shadow-card">
            <div className="flex items-center gap-3">
              <span className="size-8 rounded-full" style={{ background: c.signature_color }} aria-hidden="true" />
              <div className="flex-1">
                <p className="font-bold">{c.name}{c.age ? `, ${c.age}` : ""}</p>
                <p className="text-sm text-ink-soft">{c.educational_role || c.role} · grows in {c.growth_area}</p>
              </div>
              <StatusPill status={c.appearance_state} />
            </div>
            {hasRole(roles, "owner") && (
              <form action={updateCharacterApproval} className="mt-3 flex gap-2">
                <input type="hidden" name="id" value={c.id} />
                <select name="appearance_state" defaultValue={c.appearance_state} aria-label="Appearance approval" className={smallInput}>
                  <option value="proposed">Proposed</option>
                  <option value="approved">Approved</option>
                  <option value="retired">Retired</option>
                </select>
                <button className={smallButton}>Save</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
