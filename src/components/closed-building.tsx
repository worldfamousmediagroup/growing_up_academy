import { ButtonLink } from "@/components/ui";
import { CHARM_PLACE, lockMessage, type CharmProgress, type LockReason } from "@/lib/campus-unlock";

/** What a child sees at a closed door: which course to finish (and/or that a grown-up is needed), and the way to Charm School. */
export function ClosedBuilding({ needs, charm, thing = "building" }: { needs: LockReason[]; charm: CharmProgress; thing?: "building" | "lesson" }) {
  const needsCharm = needs.includes("charm");
  return (
    <div className="space-y-4 rounded-3xl bg-white p-8 text-center shadow-card" data-testid="closed-building">
      <p aria-hidden="true" className="text-5xl">🔒</p>
      <p className="kid-font text-2xl font-semibold text-navy">{lockMessage(needs, charm, thing)}</p>
      {needsCharm && charm.total > 0 && (
        <p className="text-lg text-ink-soft">
          You have finished {charm.finished} of {charm.total} lessons so far.
        </p>
      )}
      {needsCharm && (
        <ButtonLink href={`/student/place/${CHARM_PLACE}`} variant="gold" className="min-h-14 text-lg">
          Go to Charm School
        </ButtonLink>
      )}
    </div>
  );
}
