import { notFound } from "next/navigation";
import { requireChild } from "@/lib/auth";
import { getChildLearning, getWorldState } from "@/lib/student";
import { getMission } from "@/world/missions";
import { ClassicMission } from "./classic-mission";

export const metadata = { title: "Adventure picture cards" };

/**
 * Classic Mode for a world mission: the same steps as picture cards, with no
 * 3D at all. Progress is shared with the 3D version (one record per child).
 */
export default async function MissionCardsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { token } = await requireChild();
  const { slug } = await params;
  const mission = getMission(slug);
  if (!mission) notFound();
  const world = await getWorldState(token);
  const progress = world.missions.find((m) => m.slug === slug);
  if (!world.open || !progress || progress.locked) notFound();
  const { profile } = await getChildLearning(token);
  return (
    <ClassicMission
      slug={slug}
      startStep={progress.next_step}
      finishedBefore={progress.times_completed > 0}
      big={!!(profile.large_buttons || profile.simplified_layout)}
      reducedMotion={!!profile.reduced_motion}
      soundOn={!profile.mute_all}
      worldHref={world.three_d ? "/student/world" : null}
    />
  );
}
