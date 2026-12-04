import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, smallButton } from "@/components/admin-ui";
import { ContentBlocks } from "@/components/content-blocks";
import { LessonEditor } from "@/components/lesson-editor";
import { hasRole, requireStaff } from "@/lib/auth";
import { CONTENT_STATUSES, contentBody, toEditorText } from "@/lib/content";
import { recordContentReview, rollbackLesson, saveLessonVariant } from "../../actions";
import { AccessibleVersions, ReviewSignOffs } from "@/components/every-ability-admin";

export default async function LessonAdmin({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ variant?: string; review?: string }> }) {
  const { supabase, roles } = await requireStaff(["content_editor", "content_reviewer"]);
  const [{ id }, notes] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: lesson } = await supabase
    .from("lessons")
    .select("id, title, summary, body, estimated_minutes, is_sample, free_preview, kind, status, publish_at, current_version, course:courses(program:programs(slug))")
    .eq("id", id)
    .maybeSingle();
  if (!lesson) notFound();
  const { data: versions } = await supabase
    .from("content_versions")
    .select("version, note, created_at")
    .eq("entity_type", "lesson")
    .eq("entity_id", id)
    .order("version", { ascending: false })
    .limit(20);
  const [{ data: variants }, { data: reviews }] = await Promise.all([
    supabase.from("lesson_variants").select("level, body, reading_level, is_sample, status").eq("lesson_id", id),
    supabase.from("content_reviews").select("id, review_kind, outcome, reviewer_name, reviewer_role, notes, reviewed_on, content_version").eq("entity_type", "lesson").eq("entity_id", id).order("created_at", { ascending: false }),
  ]);
  const blocks = contentBody.safeParse(lesson.body);
  const programSlug = (lesson.course as unknown as { program: { slug: string } | null } | null)?.program?.slug;
  return (
    <>
      {programSlug && <Link href={`/admin/programs/${programSlug}`} className="text-sm font-bold text-royal">← Program</Link>}
      <AdminTitle title={lesson.title}>Version {lesson.current_version}. Every save keeps the previous version.</AdminTitle>
      <div className="grid gap-6 xl:grid-cols-2">
        <LessonEditor lesson={lesson} text={toEditorText(blocks.success ? blocks.data : [])} statuses={[...CONTENT_STATUSES]} />
        <div className="space-y-6">
          <section className="rounded-xl bg-ivory p-5">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-ink-soft">Preview</h2>
            <ContentBlocks blocks={blocks.success ? blocks.data : []} />
          </section>
          <section className="rounded-xl bg-white p-5 shadow-card">
            <h2 className="text-lg">Version history</h2>
            {(versions ?? []).length === 0 && <p className="text-sm text-ink-soft">No earlier versions yet.</p>}
            <ul className="mt-2 divide-y divide-navy/10 text-sm">
              {(versions ?? []).map((v) => (
                <li key={v.version} className="flex items-center justify-between gap-3 py-2">
                  <span>v{v.version - 1} saved {new Date(v.created_at).toLocaleString("en-US")} {v.note && `· ${v.note}`}</span>
                  {hasRole(roles, "content_reviewer") && (
                    <form action={rollbackLesson}>
                      <input type="hidden" name="id" value={lesson.id} />
                      <input type="hidden" name="version" value={v.version} />
                      <button className={smallButton}>Restore</button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
      <AccessibleVersions
        lessonId={lesson.id}
        variants={(variants ?? []).map((v) => ({ ...v, text: toEditorText(contentBody.safeParse(v.body).data ?? []) }))}
        canPublish={hasRole(roles, "content_reviewer")}
        note={notes.variant}
        save={saveLessonVariant}
      />
      <ReviewSignOffs
        entityType="lesson"
        entityId={lesson.id}
        version={lesson.current_version}
        back={`/admin/lessons/${lesson.id}`}
        reviews={reviews ?? []}
        canRecord={hasRole(roles, "content_reviewer")}
        note={notes.review}
        record={recordContentReview}
      />
    </>
  );
}
