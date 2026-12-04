import Link from "next/link";
import { AdminTitle, smallButton, smallInput, Table } from "@/components/admin-ui";
import { Notice } from "@/components/ui";
import { requireStaff } from "@/lib/auth";
import { copyVersion } from "./actions";

export const metadata = { title: "Onboarding builder" };

const STATUS: Record<string, string> = { draft: "Draft", in_review: "In review", published: "Live", archived: "Archived", scheduled: "Scheduled" };

type Stats = { versions: { version_id: string; started: number; completed: number; in_progress: number; stopped: number; deep: number }[]; stopped_at: Record<string, number> };

/** My Growth Journey questionnaire versions, with completion totals. No family data is shown. */
export default async function OnboardingBuilder({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { supabase } = await requireStaff(["content_editor", "content_reviewer"]);
  const { error } = await searchParams;
  const [{ data: versions }, { data: stats }] = await Promise.all([
    supabase.from("onboarding_versions").select("id, version, name, status, is_sample, published_at, created_at, notes").order("version", { ascending: false }),
    supabase.rpc("onboarding_stats"),
  ]);
  const s = (stats ?? { versions: [], stopped_at: {} }) as Stats;
  const byVersion = new Map(s.versions.map((v) => [v.version_id, v]));
  const live = (versions ?? []).find((v) => v.status === "published");
  const stoppedAt = Object.entries(s.stopped_at).sort((a, b) => b[1] - a[1]).slice(0, 6);
  return (
    <>
      <AdminTitle title="Onboarding builder">
        My Growth Journey questions, conditions, weights and the objective map. Only a draft can be edited; a reviewer publishes it, and the previous live version is archived.
      </AdminTitle>
      {error && <div className="mb-4"><Notice tone="error">That could not be done. Check your role and try again.</Notice></div>}
      <div className="mb-6 flex flex-wrap gap-3">
        <Link href="/admin/onboarding/map" className={`${smallButton} inline-flex items-center bg-white text-navy ring-1 ring-navy/15`}>Objective map</Link>
      </div>
      <Table head={["Version", "Status", "Started", "Finished", "In progress", "Stopped", "Deeper check", ""]}>
        {(versions ?? []).map((v) => {
          const st = byVersion.get(v.id);
          return (
            <tr key={v.id}>
              <td className="px-4 py-3"><Link href={`/admin/onboarding/${v.id}`} className="font-bold text-royal underline">{v.version}. {v.name}</Link>{v.is_sample && <span className="ml-2 text-xs text-ink-soft">sample wording</span>}</td>
              <td className="px-4 py-3">{STATUS[v.status] ?? v.status}</td>
              <td className="px-4 py-3">{st?.started ?? 0}</td>
              <td className="px-4 py-3">{st?.completed ?? 0}</td>
              <td className="px-4 py-3">{st?.in_progress ?? 0}</td>
              <td className="px-4 py-3">{st?.stopped ?? 0}</td>
              <td className="px-4 py-3">{st?.deep ?? 0}</td>
              <td className="px-4 py-3">
                <form action={copyVersion} className="flex gap-2">
                  <input type="hidden" name="source" value={v.id} />
                  <input name="name" aria-label={`Name for a new draft copied from version ${v.version}`} placeholder="New draft name" className={smallInput} />
                  <button className={smallButton}>Make a draft</button>
                </form>
              </td>
            </tr>
          );
        })}
      </Table>
      <p className="mt-2 text-sm text-ink-soft">&ldquo;Stopped&rdquo; counts onboardings with no change for 14 days. Families can always pick up where they left off.</p>
      {stoppedAt.length > 0 && (
        <section className="mt-6">
          <h2 className="text-xl">Where unfinished onboardings are paused</h2>
          <ul className="mt-2 text-sm">
            {stoppedAt.map(([step, n]) => <li key={step}><code>{step}</code>: {n}</li>)}
          </ul>
        </section>
      )}
      {!live && <div className="mt-6"><Notice tone="warning">No version is live, so families cannot start onboarding.</Notice></div>}
    </>
  );
}
