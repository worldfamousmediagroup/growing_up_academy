import Link from "next/link";
import { notFound } from "next/navigation";
import { requireChild } from "@/lib/auth";
import { readAvatar } from "@/lib/avatars";
import { getChildLearning, getWorldState } from "@/lib/student";
import { comfortFromProfile } from "@/world/accessibility/comfort";
import { WorldLoader } from "@/world/components/WorldLoader";

export const metadata = { title: "Academy World" };

const FIRST_MISSION = "a-seat-at-the-table";

/**
 * Academy World (3D Adventure Mode). Optional: Classic Learning Mode stays the
 * main way in, and nothing here is needed to finish any lesson. Hidden until
 * the owner turns on the academy_world flag; a grown-up can turn 3D off for
 * one child, and the mission then plays as picture cards.
 */
export default async function AcademyWorldPage() {
  const { token, child } = await requireChild();
  const world = await getWorldState(token);
  if (!world.open) notFound();
  const classicHref = `/student/world/cards/${FIRST_MISSION}`;
  if (!world.three_d) {
    return (
      <div className="mx-auto max-w-xl space-y-4 rounded-[2rem] border-4 border-white bg-white p-8 text-center shadow-card">
        <h1 className="kid-font text-3xl font-semibold text-navy">3D Academy World is resting today</h1>
        <p className="text-lg text-ink">Your grown-up chose picture cards for now. You can still play A Seat at the Table with Ms. Grace!</p>
        <Link href={classicHref} className="kid-btn kid-btn-sun inline-flex min-h-14 items-center rounded-full px-6 text-lg">Play with picture cards</Link>
      </div>
    );
  }
  const { profile } = await getChildLearning(token);
  const progress = world.missions.find((m) => m.slug === FIRST_MISSION);
  return (
    <WorldLoader
      nickname={child.nickname}
      avatar={readAvatar(child.avatar)}
      baseComfort={comfortFromProfile(profile)}
      homeHref="/student"
      classicHref={classicHref}
      mission={{ slug: FIRST_MISSION, nextStep: progress?.next_step ?? 0, timesCompleted: progress?.times_completed ?? 0 }}
    />
  );
}
