import { ActionMessage, Panel, Pill, StudioTable, StudioTitle, studioButton, studioButtonQuiet, studioInput, studioLabel } from "@/components/studio/ui";
import { ASSET_CATEGORIES, categoryLabel, dollars } from "@/lib/studio/constants";
import { requireStudio } from "@/lib/studio/server";
import { createAsset, setAssetApproval } from "../actions";

export const metadata = { title: "Asset Library" };

const approvalTone = { approved: "good", proposed: "warn", retired: "muted" } as const;

export default async function AssetsPage({ searchParams }: { searchParams: Promise<{ category?: string; q?: string; saved?: string; error?: string }> }) {
  const [{ supabase: db, isOwner }, sp] = await Promise.all([requireStudio(), searchParams]);
  let query = db.from("studio_assets").select("id, name, category, version, source, provider, license, commercial_use, approval, storage_path, tags, cost_cents, created_at").order("created_at", { ascending: false }).limit(200);
  if (sp.category && ASSET_CATEGORIES.some(([k]) => k === sp.category)) query = query.eq("category", sp.category);
  if (sp.q?.trim()) query = query.ilike("name", `%${sp.q.trim().replace(/[%_,()]/g, "")}%`);
  const { data: assets } = await query;
  return (
    <>
      <StudioTitle eyebrow="Asset Library" title="Production assets">
        One record for every character model, reference, voice, environment, music track, scene and episode, with its license, source, cost and approval. Large files live in video storage, never in GitHub.
      </StudioTitle>
      <ActionMessage saved={sp.saved} error={sp.error} />
      <Panel className="mb-5">
        <form className="flex flex-wrap items-end gap-2">
          <label className="block min-w-48 flex-1"><span className={studioLabel}>Search by name</span><input name="q" defaultValue={sp.q ?? ""} className={studioInput} /></label>
          <label className="block min-w-48"><span className={studioLabel}>Category</span>
            <select name="category" defaultValue={sp.category ?? ""} className={studioInput}><option value="">All</option>{ASSET_CATEGORIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          </label>
          <button className={studioButtonQuiet}>Filter</button>
        </form>
      </Panel>
      <StudioTable head={["Asset", "Category", "Source and license", "Cost", "Approval"]}>
        {(assets ?? []).map((a) => (
          <tr key={a.id} className="align-top">
            <td className="px-4 py-3"><p className="font-bold text-white">{a.name}</p><p className="text-xs text-white/60">v{a.version}{a.storage_path ? ` · ${a.storage_path}` : ""}{a.tags?.length ? ` · ${a.tags.join(", ")}` : ""}</p></td>
            <td className="px-4 py-3">{categoryLabel(a.category)}</td>
            <td className="px-4 py-3 text-white/80"><p>{a.provider}{a.source ? `: ${a.source}` : ""}</p><p className="text-xs text-white/60">{a.license || "License not recorded"} · {a.commercial_use ? "Commercial use OK" : "Not for commercial use"}</p></td>
            <td className="px-4 py-3">{a.cost_cents != null ? dollars(a.cost_cents) : "—"}</td>
            <td className="px-4 py-3">
              <Pill tone={approvalTone[a.approval as keyof typeof approvalTone] ?? "muted"}>{a.approval}</Pill>
              <form action={setAssetApproval} className="mt-2 flex gap-1">
                <input type="hidden" name="id" value={a.id} />
                {isOwner && a.approval !== "approved" && <button name="approval" value="approved" className="rounded border border-white/20 px-2 py-1 text-xs hover:bg-white/10">Approve</button>}
                {a.approval !== "retired" && <button name="approval" value="retired" className="rounded border border-white/20 px-2 py-1 text-xs hover:bg-white/10">Retire</button>}
              </form>
            </td>
          </tr>
        ))}
      </StudioTable>
      {(assets ?? []).length === 0 && <p className="mt-3 text-white/70">No assets match.</p>}

      <Panel title="Record an asset" className="mt-5">
        <form action={createAsset} className="grid gap-3 md:grid-cols-3">
          <label className="block md:col-span-2"><span className={studioLabel}>Name</span><input name="name" required minLength={2} maxLength={160} className={studioInput} /></label>
          <label className="block"><span className={studioLabel}>Category</span><select name="category" className={studioInput}>{ASSET_CATEGORIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label className="block"><span className={studioLabel}>Provider</span><input name="provider" defaultValue="manual" required maxLength={80} className={studioInput} /></label>
          <label className="block md:col-span-2"><span className={studioLabel}>Source</span><input name="source" maxLength={500} placeholder="Who made it, and how" className={studioInput} /></label>
          <label className="block md:col-span-2"><span className={studioLabel}>License</span><input name="license" maxLength={1000} placeholder="e.g. Original work, work-for-hire assignment signed" className={studioInput} /></label>
          <label className="block"><span className={studioLabel}>Cost in dollars</span><input name="cost" type="number" min={0} step="0.01" className={studioInput} /></label>
          <label className="block md:col-span-2"><span className={studioLabel}>Storage path</span><input name="storage_path" maxLength={500} className={studioInput} /></label>
          <label className="block"><span className={studioLabel}>Tags (comma separated)</span><input name="tags" maxLength={300} className={studioInput} /></label>
          <label className="flex min-h-10 items-center gap-2 text-sm text-white/85 md:col-span-2"><input type="checkbox" name="commercial_use" className="size-4 accent-gua-baby" /> Commercial use is allowed</label>
          <div><button className={studioButton}>Record asset</button></div>
        </form>
      </Panel>
    </>
  );
}
