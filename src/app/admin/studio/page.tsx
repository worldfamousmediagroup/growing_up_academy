import Link from "next/link";
import { Metric, Panel, Pill, StudioNotice, StudioTitle, studioButtonQuiet } from "@/components/studio/ui";
import { EPISODE_STATUSES, dollars } from "@/lib/studio/constants";
import { providerStatus } from "@/lib/studio/providers";
import { loadBudget, loadSpent, requireStudio } from "@/lib/studio/server";

export const metadata = { title: "Animation Studio" };

/** What comes next, by phase. Shown as plain text, never as working buttons. */
const COMING = [
  ["Phase 3", "Script Studio, Storyboard Studio, shot lists, approvals"],
  ["Phase 4", "Character Studio with locked cinematic sheets, Environment Studio, Blender scene templates, local render worker"],
  ["Phase 5", "Voice Studio, lip sync, AI video providers, hybrid scenes"],
  ["Phase 6", "The 15 to 30 second cinematic test, for the owner's approval"],
  ["Phase 7", "Video Editor, music and sound, captions, export, Automatic Mode"],
  ["Phase 9", "Thumbnail Studio, Shorts Studio, Publishing Center, Production Calendar"],
];

export default async function StudioDashboard() {
  const { supabase: db, roles } = await requireStudio();
  const [{ data: episodes }, { data: series }, { count: jobsWaiting }, limits, spent] = await Promise.all([
    db.from("studio_episodes").select("id, title, status, episode_number, updated_at, studio_series(title)").order("updated_at", { ascending: false }),
    db.from("studio_series").select("id, slug, title").order("created_at"),
    db.from("studio_jobs").select("*", { count: "exact", head: true }).in("status", ["awaiting_approval", "queued", "running"]),
    loadBudget(db),
    loadSpent(db),
  ]);
  const list = episodes ?? [];
  const byStatus = EPISODE_STATUSES.map(([k, label]) => [label, list.filter((e) => e.status === k).length] as const).filter(([, n]) => n > 0);
  const providers = providerStatus();
  return (
    <>
      <StudioTitle eyebrow="Production Dashboard" title="Growing Up Academy TV">
        Private production workspace. Signed in as {roles.join(", ")}. Nothing here is shown to children, and nothing is published or bought without the owner&apos;s approval.
      </StudioTitle>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Series" value={String((series ?? []).length)} />
        <Metric label="Episodes in production" value={String(list.length)} />
        <Metric label="Spent this month" value={dollars(spent.month)} hint={`Monthly limit: ${dollars(limits.monthly)}`} />
        <Metric label="Jobs waiting or running" value={String(jobsWaiting ?? 0)} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[2fr_1fr]">
        <Panel title="Recently updated episodes" actions={<Link href="/admin/studio/series" className={studioButtonQuiet}>All series</Link>}>
          {list.length === 0 ? (
            <p className="text-white/70">No episodes yet.</p>
          ) : (
            <ul className="divide-y divide-white/10">
              {list.slice(0, 8).map((e) => (
                <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <Link href={`/admin/studio/episodes/${e.id}`} className="font-bold text-gua-baby underline-offset-2 hover:underline">
                    {e.episode_number ? `${e.episode_number}. ` : ""}{e.title}
                  </Link>
                  <Pill tone="info">{EPISODE_STATUSES.find(([k]) => k === e.status)?.[1] ?? e.status}</Pill>
                </li>
              ))}
            </ul>
          )}
          {byStatus.length > 0 && (
            <p className="mt-3 text-sm text-white/70">By stage: {byStatus.map(([l, n]) => `${l} ${n}`).join(" · ")}</p>
          )}
        </Panel>

        <div className="space-y-5">
          <Panel title="Connected services">
            <ul className="space-y-2 text-sm">
              {providers.map((p) => (
                <li key={p.id} className="flex items-start justify-between gap-2">
                  <span className="text-white/85">{p.name}</span>
                  {p.connected ? <Pill tone="good">Connected</Pill> : <Pill>Not connected</Pill>}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-white/60">Accounts are opened only with the owner. Keys are kept on the server, never shown here.</p>
          </Panel>
          <Panel title="Coming in later phases">
            <ul className="space-y-2 text-sm text-white/75">
              {COMING.map(([phase, what]) => (
                <li key={phase}><span className="font-bold text-gua-sun">{phase}:</span> {what}</li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      <div className="mt-6">
        <StudioNotice tone="info">
          Visual direction: premium cinematic animation as in the approved reference (warm sunlight, soft rounded original characters, gentle depth of field). Never blocky, game-like or slideshow.
        </StudioNotice>
      </div>
    </>
  );
}
