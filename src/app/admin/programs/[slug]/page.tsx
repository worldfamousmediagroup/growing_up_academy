import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, smallButton, smallInput } from "@/components/admin-ui";
import { StatusPill } from "@/components/ui";
import { requireStaff } from "@/lib/auth";
import { createCourse, createLesson } from "../../actions";

export default async function ProgramAdmin({ params }: { params: Promise<{ slug: string }> }) {
  const { supabase } = await requireStaff(["content_editor", "content_reviewer"]);
  const { slug } = await params;
  const { data: program } = await supabase.from("programs").select("id, name").eq("slug", slug).maybeSingle();
  if (!program) notFound();
  const { data: courses } = await supabase
    .from("courses")
    .select("id, title, status, lessons(id, title, status, sort_order, is_sample)")
    .eq("program_id", program.id)
    .order("sort_order");
  return (
    <>
      <Link href="/admin/programs" className="text-sm font-bold text-royal">← Curriculum</Link>
      <AdminTitle title={program.name} />
      <div className="space-y-5">
        {(courses ?? []).map((c) => (
          <section key={c.id} className="rounded-xl bg-white p-5 shadow-card">
            <div className="flex items-center gap-2"><h2 className="text-xl">{c.title}</h2><StatusPill status={c.status} /></div>
            <ol className="mt-3 divide-y divide-navy/10">
              {(c.lessons ?? []).sort((a, b) => a.sort_order - b.sort_order).map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-2">
                  <Link href={`/admin/lessons/${l.id}`} className="font-bold text-royal underline">{l.title}</Link>
                  <span className="flex gap-1">{l.is_sample && <StatusPill status="sample" />}<StatusPill status={l.status} /></span>
                </li>
              ))}
            </ol>
            <form action={createLesson} className="mt-3 flex flex-wrap gap-2">
              <input type="hidden" name="courseId" value={c.id} />
              <input name="title" placeholder="New lesson title" required className={smallInput} />
              <input name="slug" placeholder="lesson-slug" required pattern="[a-z0-9-]{2,60}" className={smallInput} />
              <button className={smallButton}>Add lesson</button>
            </form>
          </section>
        ))}
        <form action={createCourse} className="flex flex-wrap gap-2 rounded-xl bg-white p-5 shadow-card">
          <input type="hidden" name="programId" value={program.id} />
          <input name="title" placeholder="New course title" required className={smallInput} />
          <input name="slug" placeholder="course-slug" required pattern="[a-z0-9-]{2,60}" className={smallInput} />
          <button className={smallButton}>Add course</button>
        </form>
      </div>
    </>
  );
}
