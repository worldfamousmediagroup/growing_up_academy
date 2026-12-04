import Link from "next/link";
import { notFound } from "next/navigation";
import { ContentBlocks } from "@/components/content-blocks";
import { Button, SampleLabel } from "@/components/ui";
import { requireChild } from "@/lib/auth";
import { contentBody } from "@/lib/content";
import { createClient } from "@/lib/supabase/server";
import { completeLesson } from "../../actions";

export default async function LessonPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ done?: string }> }) {
  const { child } = await requireChild();
  const [{ id }, { done }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: lesson } = await supabase.from("lessons").select("id, title, summary, body, is_sample, course:courses(program:programs(slug, requires_premium))").eq("id", id).maybeSingle();
  if (!lesson) notFound();
  const program = (lesson.course as unknown as { program: { slug: string; requires_premium: boolean } | null } | null)?.program;
  if (program?.requires_premium) {
    const { data: ok } = await supabase.rpc("household_has_entitlement", { target: child.household_id, wanted: "premium_programs" });
    if (!ok) notFound();
  }
  // Opening a lesson records that it was started (never downgrades a finished one).
  await supabase.from("lesson_progress").upsert(
    { child_id: child.id, lesson_id: lesson.id, household_id: child.household_id, status: "started" },
    { onConflict: "child_id,lesson_id", ignoreDuplicates: true },
  );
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
