import { ActionMessage, Metric, Panel, StudioTable, StudioTitle, studioButton, studioButtonQuiet, studioInput, studioLabel } from "@/components/studio/ui";
import { COST_CATEGORIES, dollars } from "@/lib/studio/constants";
import { estimateVideoCents, estimateVoiceCents, isVideoEngine, VIDEO_ENGINES } from "@/lib/studio/pricing";
import { loadBudget, loadSpent, requireStudio } from "@/lib/studio/server";
import { periodStarts } from "@/lib/studio/budget";
import { recordCost, updateBudget } from "../actions";

export const metadata = { title: "Cost Management" };

/** Supabase types an embedded row loosely; this reads its title either way. */
const episodeTitle = (v: unknown) => ((Array.isArray(v) ? v[0] : v) as { title?: string } | null)?.title ?? "";

type Sp = { saved?: string; error?: string; engine?: string; seconds?: string; takes?: string; audio?: string; chars?: string };

export default async function CostsPage({ searchParams }: { searchParams: Promise<Sp> }) {
  const [{ supabase: db, isOwner }, sp] = await Promise.all([requireStudio(), searchParams]);
  const { month } = periodStarts();
  const [limits, spent, { data: ledger }, { data: episodes }] = await Promise.all([
    loadBudget(db),
    loadSpent(db),
    db.from("studio_cost_ledger").select("id, occurred_at, category, provider, description, amount_cents, studio_episodes(title)").order("occurred_at", { ascending: false }).limit(100),
    db.from("studio_episodes").select("id, title, episode_number").order("episode_number", { nullsFirst: false }),
  ]);
  const thisMonth = (ledger ?? []).filter((r) => new Date(r.occurred_at) >= month);
  const byCategory = COST_CATEGORIES.map((c) => [c, thisMonth.filter((r) => r.category === c).reduce((t, r) => t + r.amount_cents, 0)] as const).filter(([, v]) => v > 0);

  // Estimate calculator (nothing runs; it only shows the arithmetic).
  const engine = sp.engine && isVideoEngine(sp.engine) ? sp.engine : "kling3_pro";
  const seconds = Math.min(Math.max(Number(sp.seconds ?? 300) || 0, 0), 3600);
  const takes = Math.min(Math.max(Number(sp.takes ?? 4) || 0, 1), 10);
  const chars = Math.min(Math.max(Number(sp.chars ?? 4500) || 0, 0), 200000);
  const videoCents = estimateVideoCents(engine, seconds, takes, sp.audio === "on");
  const voiceCents = estimateVoiceCents(chars, 4);
  const money = (c: number | null) => (c == null ? "" : (c / 100).toFixed(2));
  return (
    <>
      <StudioTitle eyebrow="Cost Management" title="Production costs and limits">
        Every provider charge is recorded here. Jobs check these limits before they start and stop or ask when a limit would be passed.
      </StudioTitle>
      <ActionMessage saved={sp.saved} error={sp.error} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Metric label="Today" value={dollars(spent.today)} hint={`Limit ${dollars(limits.daily)}`} />
        <Metric label="This week" value={dollars(spent.week)} hint={`Limit ${dollars(limits.weekly)}`} />
        <Metric label="This month" value={dollars(spent.month)} hint={`Limit ${dollars(limits.monthly)}`} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Spending limits">
          <form action={updateBudget} className="grid gap-3 sm:grid-cols-2">
            {([
              ["daily", "Per day", limits.daily], ["weekly", "Per week", limits.weekly], ["monthly", "Per month", limits.monthly],
              ["per_episode", "Per episode", limits.perEpisode], ["per_job", "Per single job", limits.perJob], ["ask_above", "Ask me before any job above", limits.askAbove],
            ] as const).map(([name, label, value]) => (
              <label key={name} className="block"><span className={studioLabel}>{label} ($)</span>
                <input name={name} type="number" min={0} step="0.01" defaultValue={money(value)} placeholder="No limit" disabled={!isOwner} className={studioInput} />
              </label>
            ))}
            <div className="sm:col-span-2">{isOwner ? <button className={studioButton}>Save limits</button> : <p className="text-sm text-white/70">Only the owner changes limits.</p>}</div>
          </form>
        </Panel>

        <Panel title="Estimate before you make">
          <form className="grid gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2"><span className={studioLabel}>Video engine</span>
              <select name="engine" defaultValue={engine} className={studioInput}>{Object.entries(VIDEO_ENGINES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
            </label>
            <label className="block"><span className={studioLabel}>Finished seconds</span><input name="seconds" type="number" min={1} max={3600} defaultValue={seconds} className={studioInput} /></label>
            <label className="block"><span className={studioLabel}>Takes per shot (average)</span><input name="takes" type="number" min={1} max={10} defaultValue={takes} className={studioInput} /></label>
            <label className="block"><span className={studioLabel}>Dialogue characters</span><input name="chars" type="number" min={0} max={200000} defaultValue={chars} className={studioInput} /></label>
            <label className="flex min-h-10 items-center gap-2 self-end text-sm text-white/85"><input type="checkbox" name="audio" defaultChecked={sp.audio === "on"} className="size-4 accent-gua-baby" /> Generate sound with the video</label>
            <div className="sm:col-span-2"><button className={studioButtonQuiet}>Estimate</button></div>
          </form>
          <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
            <div><dt className="text-white/60">Video</dt><dd className="text-lg font-bold text-gua-sun">{dollars(videoCents)}</dd></div>
            <div><dt className="text-white/60">Voices (4 takes)</dt><dd className="text-lg font-bold text-gua-sun">{dollars(voiceCents)}</dd></div>
            <div><dt className="text-white/60">Per finished minute</dt><dd className="text-lg font-bold text-gua-sun">{seconds > 0 ? dollars(Math.round(((videoCents + voiceCents) / seconds) * 60)) : "—"}</dd></div>
          </dl>
          <p className="mt-2 text-xs text-white/60">List prices read 2026-12-08 (Runway API at $0.01 per credit, ElevenLabs $0.08 per 1,000 characters). Estimates only; the provider&apos;s bill is the real cost.</p>
        </Panel>
      </div>

      <Panel title="This month by category" className="mt-5">
        {byCategory.length === 0 ? <p className="text-white/70">Nothing spent this month.</p> : (
          <ul className="flex flex-wrap gap-4 text-sm">{byCategory.map(([c, v]) => <li key={c}><span className="text-white/70">{c}</span> <span className="font-bold text-gua-sun">{dollars(v)}</span></li>)}</ul>
        )}
      </Panel>

      <div className="mt-5 grid items-start gap-5 xl:grid-cols-[2fr_1fr]">
        <StudioTable head={["Date", "Category", "Provider", "What", "Amount"]}>
          {(ledger ?? []).map((r) => (
            <tr key={r.id}>
              <td className="px-4 py-3">{new Date(r.occurred_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</td>
              <td className="px-4 py-3">{r.category}</td>
              <td className="px-4 py-3">{r.provider}</td>
              <td className="px-4 py-3 text-white/80">{r.description}{episodeTitle(r.studio_episodes) ? ` (${episodeTitle(r.studio_episodes)})` : ""}</td>
              <td className="px-4 py-3 font-bold">{dollars(r.amount_cents)}</td>
            </tr>
          ))}
          {(ledger ?? []).length === 0 && <tr><td colSpan={5} className="px-4 py-3 text-white/70">No costs recorded yet.</td></tr>}
        </StudioTable>
        <Panel title="Record a cost paid elsewhere">
          <form action={recordCost} className="space-y-3">
            <label className="block"><span className={studioLabel}>Category</span><select name="category" className={studioInput}>{COST_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="block"><span className={studioLabel}>Provider</span><input name="provider" required maxLength={80} className={studioInput} /></label>
            <label className="block"><span className={studioLabel}>What for</span><input name="description" maxLength={500} className={studioInput} /></label>
            <label className="block"><span className={studioLabel}>Amount ($)</span><input name="amount" type="number" min={0.01} step="0.01" required className={studioInput} /></label>
            <label className="block"><span className={studioLabel}>Episode (optional)</span>
              <select name="episode_id" className={studioInput}><option value="">None</option>{(episodes ?? []).map((e) => <option key={e.id} value={e.id}>{e.episode_number ? `${e.episode_number}. ` : ""}{e.title}</option>)}</select>
            </label>
            <button className={studioButton}>Record cost</button>
          </form>
        </Panel>
      </div>
    </>
  );
}
