import Link from "next/link";
import { notFound } from "next/navigation";
import { ContentBlocks } from "@/components/content-blocks";
import { Button, SampleLabel } from "@/components/ui";
import { requireChild } from "@/lib/auth";
import { contentBody } from "@/lib/content";
import { createPublicClient } from "@/lib/supabase/server";
import { completeLesson } from "../../actions";

export default async function LessonPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ done?: string }> }) {
  const { token, child } = await requireChild();
  const [{ id }, { done }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = createPublicClient();
  const { data: lesson } = await supabase.from("lessons").select("id, title, summary, body, is_sample").eq("id", id).maybeSingle();
  if (!lesson) notFound();
  // The database checks that the lesson is live and, for a premium program, that
  // the family has it; then records that it was started (never downgrading a finished one).
  const { data: allowed } = await supabase.rpc("child_mark_lesson", { token, lesson: lesson.id, finished: false });
  if (!allowed) notFound();
  const body = contentBody.safeParse(lesson.body);
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <Link href="/student/place/charm-school" className="font-bold text-royal">← Back</Link>
      {lesson.is_sample && <SampleLabel />}
      <h1 className="font-display text-4xl text-royal">{lesson.title}</h1>
      <div className="rounded-3xl bg-white p-6 shadow-card sm:p-8">
        <ContentBlocks blocks={body.success ? body.data : []} large />
      </div>
      {done ? (
        <div className="rounded-3xl bg-leaf/15 p-6 text-center">
          <p className="font-display text-3xl text-green-900">Well done, {child.nickname}!</p>
          <p className="mt-2 text-lg">You finished this lesson.</p>
          <Link href="/student/place/charm-school" className="mt-4 inline-block font-bold text-royal underline">Choose another lesson</Link>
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
