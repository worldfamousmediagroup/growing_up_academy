import { Panel, Pill, StudioNotice, StudioTable, StudioTitle } from "@/components/studio/ui";
import { dollars } from "@/lib/studio/constants";
import { requireStudio } from "@/lib/studio/server";

export const metadata = { title: "Render Queue" };

const tone = { awaiting_approval: "warn", queued: "info", running: "info", succeeded: "good", failed: "bad", cancelled: "muted" } as const;

export default async function QueuePage() {
  const { supabase: db } = await requireStudio();
  const { data: jobs } = await db.from("studio_jobs").select("id, label, kind, provider, status, progress, estimated_cost_cents, actual_cost_cents, error, created_at, studio_episodes(title)").order("created_at", { ascending: false }).limit(100);
  return (
    <>
      <StudioTitle eyebrow="Render Queue" title="Jobs">Every generation, render and assembly job, its progress and its cost.</StudioTitle>
      <div className="mb-5">
        <StudioNotice tone="info">No workers are connected yet. AI generation jobs arrive in Phase 5 and the local Blender render worker in Phase 4; each job waits for approval when its estimate is above the owner&apos;s limit.</StudioNotice>
      </div>
      {(jobs ?? []).length === 0 ? (
        <Panel><p className="text-white/70">The queue is empty.</p></Panel>
      ) : (
        <StudioTable head={["Job", "Episode", "Provider", "Status", "Estimate", "Actual"]}>
          {(jobs ?? []).map((j) => (
            <tr key={j.id}>
              <td className="px-4 py-3"><p className="font-bold">{j.label}</p><p className="text-xs text-white/60">{j.kind}</p></td>
              <td className="px-4 py-3">{((Array.isArray(j.studio_episodes) ? j.studio_episodes[0] : j.studio_episodes) as { title?: string } | null)?.title ?? "—"}</td>
              <td className="px-4 py-3">{j.provider}</td>
              <td className="px-4 py-3"><Pill tone={tone[j.status as keyof typeof tone] ?? "muted"}>{j.status.replace(/_/g, " ")}{j.status === "running" ? ` ${j.progress}%` : ""}</Pill>{j.error && <p className="mt-1 text-xs text-red-200">{j.error}</p>}</td>
              <td className="px-4 py-3">{j.estimated_cost_cents != null ? dollars(j.estimated_cost_cents) : "—"}</td>
              <td className="px-4 py-3">{j.actual_cost_cents != null ? dollars(j.actual_cost_cents) : "—"}</td>
            </tr>
          ))}
        </StudioTable>
      )}
    </>
  );
}
