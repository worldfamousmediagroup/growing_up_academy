import { ButtonLink } from "@/components/ui";
import { CHARM_PLACE, lockMessage, type CharmProgress, type LockReason } from "@/lib/campus-unlock";
import { Icon } from "@/components/gua/icons";

/** What a child sees at a closed door: which course to finish (and/or that a grown-up is needed), and the way to Charm School. */
export function ClosedBuilding({ needs, charm, thing = "building" }: { needs: LockReason[]; charm: CharmProgress; thing?: "building" | "lesson" }) {
  const needsCharm = needs.includes("charm");
  return (
    <div className="gua-card space-y-4 p-8 text-center" data-testid="closed-building">
      <span className="mx-auto grid size-24 place-items-center rounded-full bg-gua-soft-blue"><Icon name="lock" size={64} /></span>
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
