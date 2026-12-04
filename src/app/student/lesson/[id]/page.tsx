import Link from "next/link";
import { notFound } from "next/navigation";
import { ContentBlocks } from "@/components/content-blocks";
import { QuizList } from "@/components/storybook/quiz";
import { Button, SampleLabel } from "@/components/ui";
import { requireChild } from "@/lib/auth";
import { contentBody } from "@/lib/content";
import { parseQuiz, type Quiz } from "@/lib/storybook";
import { createPublicClient } from "@/lib/supabase/server";
import { completeLesson, recordActivity } from "../../actions";

export default async function LessonPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ done?: string }> }) {
  const { token, child } = await requireChild();
  const [{ id }, { done }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = createPublicClient();
  const { data: lesson } = await supabase.from("lessons").select("id, title, summary, body, is_sample, course:courses(program_id)").eq("id", id).maybeSingle();
  if (!lesson) notFound();
  // The database checks that the lesson is live and, for a premium program, that
  // the family has it; then records that it was started (never downgrading a finished one).
  const { data: allowed } = await supabase.rpc("child_mark_lesson", { token, lesson: lesson.id, finished: false });
  if (!allowed) notFound();
  const body = contentBody.safeParse(lesson.body);
  const programId = (lesson.course as unknown as { program_id: string } | null)?.program_id ?? "";
  const [{ data: place }, { data: activities }, { data: results }] = await Promise.all([
    supabase.from("campus_locations").select("slug").eq("program_id", programId).limit(1).maybeSingle(),
    supabase.from("activities").select("id, type, title, prompt, config, is_sample").eq("lesson_id", lesson.id).order("sort_order"),
    supabase.rpc("child_activity_results", { token }),
  ]);
  const back = `/student/place/${place?.slug ?? "charm-school"}`;
  const quizzes = (activities ?? []).map(parseQuiz).filter((q): q is Quiz => q !== null);
  const solved = ((results ?? []) as { activity_id: string; solved: boolean }[]).filter((r) => r.solved).map((r) => r.activity_id);
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <Link href={back} className="font-bold text-royal">← Back</Link>
      {lesson.is_sample && <SampleLabel />}
      <h1 className="font-display text-4xl text-royal">{lesson.title}</h1>
      <div className="rounded-3xl bg-white p-6 shadow-card sm:p-8">
        <ContentBlocks blocks={body.success ? body.data : []} large />
      </div>
      {quizzes.length > 0 && (
        <section aria-label="Quiz" className="space-y-3">
          <h2 className="font-display text-3xl text-royal">Quick quiz</h2>
          <QuizList quizzes={quizzes} record={recordActivity} solvedIds={solved} />
        </section>
      )}
      {done ? (
        <div className="rounded-3xl bg-leaf/15 p-6 text-center">
          <p className="font-display text-3xl text-green-900">Well done, {child.nickname}!</p>
          <p className="mt-2 text-lg">You finished this lesson.</p>
          <Link href={back} className="mt-4 inline-block font-bold text-royal underline">Choose another lesson</Link>
        </div>
      ) : (
        <form action={completeLesson}>
          <input type="hidden" name="lessonId" value={lesson.id} />
          <Button variant="gold" className="w-full text-lg">I finished this lesson</Button>
        </form>
      )}
    </article>
  );
}
