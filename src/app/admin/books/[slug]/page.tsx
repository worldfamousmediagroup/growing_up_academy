import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, smallButton, smallInput } from "@/components/admin-ui";
import { Notice, StatusPill } from "@/components/ui";
import { hasRole, requireStaff } from "@/lib/auth";
import { ACCESS_LABEL, editionState } from "@/lib/book-editions";
import { setBookAccess, unpublishBook } from "../actions";
import { AccessFields, BookUpload, DetailsForm, PublishForm } from "../forms";

export const metadata = { title: "Manage a book" };

export default async function BookAdmin({ params }: { params: Promise<{ slug: string }> }) {
  const { supabase, roles } = await requireStaff(["content_editor", "content_reviewer"]);
  const { slug } = await params;
  const { data: book } = await supabase.from("storybooks").select("*").eq("slug", slug).maybeSingle();
  if (!book) notFound();
  const [{ data: rows }, { data: programs }, { data: pages }] = await Promise.all([
    supabase.from("storybook_editions").select("*").eq("storybook_id", book.id).order("number", { ascending: false }),
    supabase.from("programs").select("id, slug, name").order("sort_order"),
    supabase.from("storybook_pages").select("edition").eq("storybook_id", book.id),
  ]);
  const editions = await Promise.all((rows ?? []).map(async (e) => {
    const { data } = await supabase.rpc("storybook_missing_files", { book: book.id, wanted_edition: e.number });
    return { ...e, missing: (data ?? []) as string[], pages: (pages ?? []).filter((p) => p.edition === e.number).length };
  }));
  const reviewer = hasRole(roles, "content_reviewer");
  const editor = hasRole(roles, "content_editor");
  const now = new Date();
  const field = `${smallInput} mt-1 block w-full`;
  return (
    <div className="space-y-6">
      <Link href="/admin/books" className="font-bold text-royal">← All books</Link>
      <AdminTitle title={book.title}>{book.summary}</AdminTitle>
      {editions.length === 0 && <Notice>This book has only its sample story. Add the finished book on the Manage Books page.</Notice>}
      {editions.map((e) => {
        const state = editionState(e, now);
        return (
          <section key={e.number} aria-labelledby={`edition-${e.number}`} className="gua-card space-y-4 p-5">
            <div className="flex flex-wrap items-center gap-3">
              <h2 id={`edition-${e.number}`} className="text-2xl">Edition {e.number}</h2>
              <StatusPill status={state} />
              {state !== "draft" && <span>{ACCESS_LABEL[e.access]}{state === "scheduled" && ` · opens ${new Date(e.publish_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/New_York" })} Eastern`}</span>}
              <span className="flex-1" />
              <Link href={`/admin/books/${slug}/${e.number}/preview`} className="gua-btn gua-btn-white gua-btn-xs">Preview the book</Link>
              <Link href={`/admin/books/${slug}/${e.number}`} className="gua-btn gua-btn-white gua-btn-xs">Edit its {e.pages} pages</Link>
            </div>
            {e.missing.length > 0 && <Notice tone="warning">Still needs {e.missing.length} {e.missing.length === 1 ? "picture" : "pictures"}: {e.missing.slice(0, 8).join(", ")}{e.missing.length > 8 && " and more"}.</Notice>}
            {(reviewer || (editor && state === "draft")) && <BookUpload slug={slug} edition={e.number} />}
            {!reviewer ? (
              <p className="text-ink-soft">A reviewer approves and publishes books.</p>
            ) : state === "draft" ? (
              e.missing.length === 0 && <PublishForm book={book.id} edition={e.number}><AccessFields /></PublishForm>
            ) : (
              <div className="flex flex-wrap items-end gap-3">
                <form action={setBookAccess} className="flex flex-wrap items-end gap-3">
                  <input type="hidden" name="book" value={book.id} /><input type="hidden" name="edition" value={e.number} />
                  <AccessFields access={e.access} preview={e.preview_pages} />
                  <button className={smallButton}>Save access</button>
                </form>
                <form action={unpublishBook}>
                  <input type="hidden" name="book" value={book.id} /><input type="hidden" name="edition" value={e.number} />
                  <button className="gua-btn gua-btn-white gua-btn-xs">Unpublish</button>
                </form>
              </div>
            )}
          </section>
        );
      })}
      <section aria-labelledby="details" className="gua-card space-y-4 p-5">
        <h2 id="details" className="text-2xl">About this book</h2>
        <DetailsForm>
          <input type="hidden" name="id" value={book.id} />
          <div className="grid gap-3 md:grid-cols-2">
            <label className="text-sm font-bold">Title<input name="title" defaultValue={book.title} required className={field} /></label>
            <label className="text-sm font-bold">Subtitle<input name="subtitle" defaultValue={book.subtitle} className={field} /></label>
            <label className="text-sm font-bold">Course
              <select name="program_id" defaultValue={book.program_id ?? ""} className={field}>{(programs ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            </label>
            <div className="flex gap-3">
              <label className="flex-1 text-sm font-bold">From age<input name="age_min" type="number" min={3} max={18} defaultValue={book.age_min} className={field} /></label>
              <label className="flex-1 text-sm font-bold">To age<input name="age_max" type="number" min={3} max={18} defaultValue={book.age_max} className={field} /></label>
            </div>
          </div>
          <details>
            <summary className="cursor-pointer text-sm font-bold">Also goes with these courses ({book.related_programs.length})</summary>
            <div className="mt-2 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
              {(programs ?? []).map((p) => <label key={p.id} className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" name="related" value={p.slug} defaultChecked={book.related_programs.includes(p.slug)} /> {p.name}</label>)}
            </div>
          </details>
          <label className="block text-sm font-bold">What it teaches (one on each line)<textarea name="objectives" rows={6} defaultValue={book.objectives.join("\n")} className={field} /></label>
          <label className="block text-sm font-bold">Questions for families to talk about (one on each line)<textarea name="discussion" rows={4} defaultValue={book.discussion_questions.join("\n")} className={field} /></label>
          <label className="block text-sm font-bold">Try it at home<textarea name="home_practice" rows={3} maxLength={400} defaultValue={book.home_practice} className={field} /></label>
        </DetailsForm>
      </section>
    </div>
  );
}
