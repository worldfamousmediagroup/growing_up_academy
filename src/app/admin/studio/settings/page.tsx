import { Panel, Pill, StudioTitle } from "@/components/studio/ui";
import { providerStatus } from "@/lib/studio/providers";
import { requireStudio } from "@/lib/studio/server";

export const metadata = { title: "Studio settings" };

export default async function StudioSettings() {
  const { roles } = await requireStudio();
  const providers = providerStatus();
  return (
    <>
      <StudioTitle eyebrow="Settings" title="Studio settings">Connected services, access and the rules every production follows.</StudioTitle>
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Connected services">
          <ul className="divide-y divide-white/10">
            {providers.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div><p className="font-bold text-white">{p.name}</p><p className="text-xs text-white/60">Server setting {p.env} · used from {p.phase}</p></div>
                {p.connected ? <Pill tone="good">Connected</Pill> : <Pill>Not connected</Pill>}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-white/70">
            Keys are added only in the hosting service&apos;s server settings (encrypted there), with the owner, after the account is approved. They are never stored in the database, shown on any page, or sent to a browser. Each provider also gets its own spending cap on its dashboard.
          </p>
        </Panel>
        <Panel title="Who can use the Studio">
          <p className="text-white/80">You are signed in as: {roles.join(", ")}.</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-white/75">
            <li>Owner: everything, including spending limits, asset approval and final approval.</li>
            <li>Producer: works in the Studio only. Cannot see families, billing or plans, change limits, approve assets or give final approval.</li>
            <li>Two-step sign-in is required for every Studio session.</li>
          </ul>
        </Panel>
        <Panel title="Rules every production follows" className="xl:col-span-2">
          <ul className="list-disc space-y-1 pl-5 text-sm text-white/80">
            <li>Original characters and environments only. Never copy or name existing franchises, studios or characters.</li>
            <li>Approved character identities stay consistent; AI consistency is never guaranteed, so every scene gets a human check.</li>
            <li>No child, parent or family information is ever sent to an AI provider. Production uses fictional characters and approved curriculum only.</li>
            <li>Entertaining first, never a lecture; no manipulative engagement, no excessive stimulation, no advertising to children.</li>
            <li>Every Ability characters are shown with respect; disability is never a flaw to fix.</li>
            <li>Nothing is published without the owner&apos;s final approval, and every video for children is marked Made for Kids.</li>
            <li>Costs stay inside the owner&apos;s limits; upscaled footage is never called native 4K.</li>
          </ul>
        </Panel>
      </div>
    </>
  );
}
