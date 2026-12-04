import { AdminTitle, smallButton } from "@/components/admin-ui";
import { Notice, StatusPill } from "@/components/ui";
import { requireStaff } from "@/lib/auth";
import { toggleFlag } from "../actions";

export const metadata = { title: "Feature flags" };

export default async function FlagsAdmin() {
  const { supabase } = await requireStaff(["owner"]);
  const { data } = await supabase.from("feature_flags").select("key, description, enabled").order("key");
  return (
    <>
      <AdminTitle title="Feature flags">Turn unfinished features on or off without a release.</AdminTitle>
      <div className="mb-4"><Notice tone="warning">The live_billing flag alone never enables real charges: the server also refuses live Stripe keys until live billing is authorized in its configuration.</Notice></div>
      <ul className="space-y-2">
        {(data ?? []).map((f) => (
          <li key={f.key} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-4 shadow-card">
            <div>
              <p className="font-mono font-bold">{f.key}</p>
              <p className="text-sm text-ink-soft">{f.description}</p>
            </div>
            <form action={toggleFlag} className="flex items-center gap-3">
              <StatusPill status={f.enabled ? "approved" : "draft"} />
              <input type="hidden" name="key" value={f.key} />
              <input type="hidden" name="enabled" value={String(!f.enabled)} />
              <button className={smallButton}>{f.enabled ? "Turn off" : "Turn on"}</button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
