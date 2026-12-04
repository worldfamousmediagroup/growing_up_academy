import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DEFAULT_AVATAR } from "@/lib/avatars";
import { comfortFromProfile } from "@/world/accessibility/comfort";
import { WorldLoader } from "@/world/components/WorldLoader";

export const metadata = { title: "Academy World fixture", robots: { index: false } };

/**
 * Screenshot and test fixture for the 3D world without a database or a child
 * session. Only exists when WORLD_FIXTURES=on (local development and CI);
 * the preview and production sites return 404.
 */
async function Fixture({ searchParams }: { searchParams: Promise<{ calm?: string }> }) {
  await connection();
  if (process.env.WORLD_FIXTURES !== "on") notFound();
  const { calm } = await searchParams;
  const comfort = comfortFromProfile(calm ? { reduced_motion: true, quiet_mode: true, large_buttons: true, one_step_at_a_time: true } : {});
  return <WorldLoader nickname="Maya" avatar={{ ...DEFAULT_AVATAR }} baseComfort={comfort} homeHref="/" />;
}

export default function WorldFixture(props: { searchParams: Promise<{ calm?: string }> }) {
  return (
    <Suspense>
      <Fixture {...props} />
    </Suspense>
  );
}
