import Link from "next/link";
import { RoutineBoard } from "@/components/routine-board";
import { requireChild } from "@/lib/auth";
import { getChildLearning } from "@/lib/student";
import { checkRoutineStep, loadRoutines } from "../actions";

export const metadata = { title: "My routines" };

export default async function MyRoutinesPage() {
  const { token } = await requireChild();
  const { profile } = await getChildLearning(token);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/student" className="kid-btn kid-btn-sky min-h-11 text-base">← Back to campus</Link>
      <h1 className="text-4xl text-royal sm:text-5xl">My routines</h1>
      <RoutineBoard load={loadRoutines} check={checkRoutineStep} readAloud={profile.read_aloud && !profile.mute_all} narrationRate={profile.narration_rate} celebrations={profile.celebrations} />
    </div>
  );
}
