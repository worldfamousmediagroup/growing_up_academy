import { AdminTitle, smallButton, smallInput } from "@/components/admin-ui";
import { Notice, StatusPill } from "@/components/ui";
import { formatPrice } from "@/lib/catalog";
import { hasRole, requireStaff } from "@/lib/auth";
import { createMediaJob, updateMediaJob } from "../actions";

export const metadata = { title: "Media production queue" };

export default async function MediaAdmin() {
  const { supabase, roles } = await requireStaff(["content_editor", "content_reviewer"]);
  const { data } = await supabase.from("media_jobs").select("id, requested_asset, asset_kind, provider, generation_status, review_status, approval, estimated_cost_cents, actual_cost_cents, license_notes, created_at").order("created_at", { ascending: false });
  const money = (c: number | null) => (c == null ? "—" : formatPrice(c, "once"));
  return (
    <>
      <AdminTitle title="Media production queue">
        Track illustrations, narration, animation and video from request to approval. Nothing reaches children until a reviewer approves it.
      </AdminTitle>
      <div className="mb-4"><Notice>No AI provider is connected yet. Jobs are tracked here and produced manually; connecting a provider needs the owner&apos;s approval and its own cost review.</Notice></div>
      <form action={createMediaJob} className="mb-6 grid gap-2 rounded-xl bg-white p-4 shadow-card md:grid-cols-[2fr_1fr_1fr_8rem_auto]">
        <input name="requested_asset" placeholder="What is needed? e.g. Book 1, page 3 illustration" required className={smallInput} />
        <select name="asset_kind" className={smallInput} aria-label="Kind">
          {["illustration", "narration", "animation", "video", "script", "quiz", "music", "other"].map((k) => <option key={k}>{k}</option>)}
        </select>
        <input name="provider" placeholder="Provider (manual)" className={smallInput} />
        <input name="estimated_cost" type="number" step="0.01" min={0} placeholder="Est. $" className={smallInput} />
        <button className={smallButton}>Add request</button>
        <input name="license_notes" placeholder="License and usage notes" className={`${smallInput} md:col-span-5`} />
      </form>
      {(data ?? []).length === 0 && <p className="text-ink-soft">The queue is empty.</p>}
      <ul className="space-y-2">
        {(data ?? []).map((j) => (
          <li key={j.id} className="rounded-xl bg-white p-4 shadow-card">
            <div className="flex flex-wrap items-center gap-2">
              <p className="flex-1 font-bold">{j.requested_asset}</p>
              <StatusPill status={j.asset_kind} />
              <StatusPill status={j.approval} />
            </div>
            <p className="text-sm text-ink-soft">{j.provider} · estimated {money(j.estimated_cost_cents)} · actual {money(j.actual_cost_cents)} {j.license_notes && `· ${j.license_notes}`}</p>
            <form action={updateMediaJob} className="mt-2 flex flex-wrap gap-2">
              <input type="hidden" name="id" value={j.id} />
              <select name="generation_status" defaultValue={j.generation_status} aria-label="Production" className={smallInput}>
                {["requested", "generating", "generated", "failed"].map((s) => <option key={s}>{s}</option>)}
              </select>
              <select name="review_status" defaultValue={j.review_status} aria-label="Review" className={smallInput}>
                {["not_reviewed", "changes_requested", "reviewed"].map((s) => <option key={s}>{s}</option>)}
              </select>
              <select name="approval" defaultValue={j.approval} aria-label="Approval" disabled={!hasRole(roles, "content_reviewer")} className={smallInput}>
                {["proposed", "approved", "retired"].map((s) => <option key={s}>{s}</option>)}
              </select>
              <input name="actual_cost" type="number" step="0.01" min={0} placeholder="Actual $" className={`${smallInput} w-28`} />
              <button className={smallButton}>Update</button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
