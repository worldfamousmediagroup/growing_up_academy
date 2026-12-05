import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DEFAULT_AVATAR } from "@/lib/avatars";
import { comfortFromProfile } from "@/world/accessibility/comfort";
import { demoCampus } from "@/world/campus";
import { WorldLoader } from "@/world/components/WorldLoader";
import { getMission, MISSION_ORDER } from "@/world/missions";
import { isSceneId } from "@/world/scenes";
import { ClassicMission } from "../../student/world/cards/[slug]/classic-mission";

export const metadata = { title: "Academy World fixture", robots: { index: false } };

/**
 * Screenshot and test fixture for the 3D world without a database or a child
 * session. Only exists when WORLD_FIXTURES=on (local development and CI);
 * the preview and production sites return 404.
 */
type Search = { calm?: string; scene?: string; step?: string; done?: string; cards?: string };

async function Fixture({ searchParams }: { searchParams: Promise<Search> }) {
  await connection();
  if (process.env.WORLD_FIXTURES !== "on") notFound();
  const { calm, scene, step, done, cards } = await searchParams;
  const comfort = comfortFromProfile(calm ? { reduced_motion: true, quiet_mode: true, large_buttons: true, one_step_at_a_time: true } : {});
  const nextStep = Math.max(0, Math.min(9, Number(step ?? 0) || 0));
  if (cards) {
    // ?cards=1 is the starter adventure; ?cards=<slug> is any other.
    const slug = getMission(cards) ? cards : "a-seat-at-the-table";
    return (
      <main className="min-h-screen bg-gradient-to-b from-sky/30 to-white p-4 sm:p-8">
        <ClassicMission slug={slug} startStep={nextStep} finishedBefore={!!done} big={!!calm} reducedMotion={!!calm} soundOn worldHref="/design-fixtures/world" demo />
      </main>
    );
  }
  return (
    <WorldLoader
      nickname="Maya"
      avatar={{ ...DEFAULT_AVATAR }}
      baseComfort={comfort}
      homeHref="/"
      cardsBase="/design-fixtures/world?cards="
      missions={MISSION_ORDER.map((slug) => ({ slug, nextStep: slug === "a-seat-at-the-table" ? nextStep : 0, timesCompleted: done ? 1 : 0 }))}
      startScene={isSceneId(scene) ? scene : "courtyard"}
      campus={demoCampus()}
      demo
    />
  );
}

export default function WorldFixture(props: { searchParams: Promise<Search> }) {
  return (
    <Suspense>
      <Fixture {...props} />
    </Suspense>
  );
}
