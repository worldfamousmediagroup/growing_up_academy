import Link from "next/link";
import { notFound } from "next/navigation";
import { LessonView } from "@/components/lesson-view";
import { LessonQuizFlow } from "@/components/lesson-quiz-flow";
import { Button, SampleLabel } from "@/components/ui";
import { requireChild } from "@/lib/auth";
import { contentBody } from "@/lib/content";
import { parseQuiz, type Quiz } from "@/lib/storybook";
import { chooseLessonBody, stepByStep } from "@/lib/learning-profile";
import { getCharmProgress, getChildLearning } from "@/lib/student";
import { CHARM_PROGRAM } from "@/lib/campus-unlock";
import { ClosedBuilding } from "@/components/closed-building";
import { createPublicClient } from "@/lib/supabase/server";
import { completeLesson, rateLesson, recordActivity } from "../../actions";
import { FEELINGS } from "@/lib/journey/adapt";

export default async function LessonPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ done?: string; felt?: string; quiz?: string }> }) {
  const { token, child } = await requireChild();
  const [{ id }, { done, felt, quiz }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = createPublicClient();
  const { data: lesson } = await supabase.from("lessons").select("id, title, summary, body, is_sample, course:courses(program_id, program:programs(slug, collection))").eq("id", id).maybeSingle();
  if (!lesson) notFound();
  // Lessons outside Charm School and Every Ability wait until a Charm School course is finished.
  const courseProgram = (lesson.course as unknown as { program: { slug: string; collection: string } | null } | null)?.program;
  if (courseProgram && courseProgram.slug !== CHARM_PROGRAM && courseProgram.collection !== "every_ability") {
    const charm = await getCharmProgress(token);
    if (!charm.done) {
      return (
        <div className="mx-auto max-w-3xl space-y-6">
          <Link href="/student/learning" className="gua-btn gua-btn-white gua-btn-sm">← Back to My Learning</Link>
          <h1 className="text-[2.2rem] tab:text-[2.8rem]">{lesson.title}</h1>
          <ClosedBuilding needs={["charm"]} charm={charm} thing="lesson" />
        </div>
      );
    }
  }
  // The database checks that the lesson is live and, for a premium program, that
  // the family has it; then records that it was started (never downgrading a finished one).
  const { data: allowed } = await supabase.rpc("child_mark_lesson", { token, lesson: lesson.id, finished: false });
  if (!allowed) notFound();
  const programId = (lesson.course as unknown as { program_id: string } | null)?.program_id ?? "";
  const [{ data: place }, { data: activities }, { data: results }, { data: variants }, { data: program }, learning] = await Promise.all([
    supabase.from("campus_locations").select("slug").eq("program_id", programId).limit(1).maybeSingle(),
    supabase.from("activities").select("id, type, title, prompt, config, is_sample").eq("lesson_id", lesson.id).order("sort_order"),
    supabase.rpc("child_activity_results", { token }),
    supabase.from("lesson_variants").select("level, body").eq("lesson_id", lesson.id),
    supabase.from("programs").select("slug, collection").eq("id", programId).maybeSingle(),
    getChildLearning(token),
  ]);
  // The simplified or detailed version when the child's profile asks for it and one exists.
  const { profile, support } = learning;
  const chosen = chooseLessonBody(lesson.body, variants ?? [], profile.instruction_level);
  const body = contentBody.safeParse(chosen.body);
  const steps = stepByStep(profile, program ? support[program.slug] : undefined);
  const back = `/student/place/${place?.slug ?? (program?.collection === "every_ability" ? "every-ability-center" : "charm-school")}`;
  const quizzes = (activities ?? []).map(parseQuiz).filter((q): q is Quiz => q !== null);
  const solved = ((results ?? []) as { activity_id: string; solved: boolean }[]).filter((r) => r.solved).map((r) => r.activity_id);
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <Link href={back} className="gua-btn gua-btn-white gua-btn-sm">← Back</Link>
      {lesson.is_sample && <SampleLabel />}
      <h1 className="text-[2.2rem] tab:text-[2.8rem]">{lesson.title}</h1>
      {done ? (
        <div className="rounded-3xl bg-leaf/15 p-6 text-center">
          {profile.celebrations && <p aria-hidden="true" className="celebration-motion text-5xl">🎉</p>}
          <p className="font-display text-3xl text-green-900">Well done, {child.nickname}!</p>
          <p className="mt-2 text-lg">You finished this lesson{quizzes.length > 0 ? " and its quiz" : ""}.</p>
          {felt ? (
            <p className="mt-3 font-bold text-green-900">Thanks for telling us!</p>
          ) : (
            <form action={rateLesson} className="mt-4">
              <input type="hidden" name="lessonId" value={lesson.id} />
              <p className="text-lg font-bold">How did it feel?</p>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {FEELINGS.map((f) => (
                  <button key={f.value} name="feeling" value={f.value} className="min-h-12 rounded-full bg-white px-5 text-lg font-bold text-navy shadow-card ring-1 ring-navy/10 hover:bg-sky/20">
                    <span aria-hidden="true">{f.emoji}</span> {f.label}
                  </button>
                ))}
              </div>
            </form>
          )}
          <Link href={back} className="mt-4 inline-block font-bold text-royal underline">Choose another lesson</Link>
        </div>
      ) : (
        <LessonQuizFlow
          quizzes={quizzes}
          solvedIds={solved}
          record={recordActivity}
          startInQuiz={quiz === "1"}
          lesson={
            <div className="rounded-3xl bg-white p-6 shadow-card sm:p-8">
              <LessonView blocks={body.success ? body.data : []} stepByStep={steps} readAloud={profile.read_aloud && !profile.mute_all} narrationRate={profile.narration_rate} />
            </div>
          }
          finish={
            <form action={completeLesson}>
              <input type="hidden" name="lessonId" value={lesson.id} />
              <Button variant="gold" className="w-full text-lg">I finished this lesson</Button>
            </form>
          }
        />
      )}
    </article>
  );
}
