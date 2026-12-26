import Link from "next/link";
import { AdminTitle, Table } from "@/components/admin-ui";
import { StatusPill } from "@/components/ui";
import { hasRole, requireStaff } from "@/lib/auth";
import { ACCESS_LABEL, editionState } from "@/lib/book-editions";
import { BookUpload } from "./forms";

export const metadata = { title: "Manage Books" };

export default async function BooksAdmin() {
  const { supabase, roles } = await requireStaff(["content_editor", "content_reviewer"]);
  const [{ data: books }, { data: editions }, { data: stats }] = await Promise.all([
    supabase.from("storybooks").select("id, slug, book_number, title, status").order("book_number"),
    supabase.from("storybook_editions").select("storybook_id, number, access, approved_at, publish_at").order("number", { ascending: false }),
    supabase.rpc("storybook_stats"),
  ]);
  const now = new Date();
  const counts = new Map(((stats ?? []) as { storybook_id: string; readers: number; finished: number; certificates: number }[]).map((s) => [s.storybook_id, s]));
  return (
    <>
      <AdminTitle title="Manage Books">Finished books for the Digital Library. A new book or a new edition stays private until a reviewer approves it.</AdminTitle>
      {hasRole(roles, "content_editor") && <div className="gua-card mb-6 p-5"><BookUpload /></div>}
      <Table head={["Book", "Editions", "Readers", "Finished", "Certificates"]}>
        {(books ?? []).map((b) => (
          <tr key={b.id}>
            <td className="px-4 py-3"><Link href={`/admin/books/${b.slug}`} className="font-bold text-royal underline">{b.title}</Link></td>
            <td className="px-4 py-3">
              <ul className="space-y-1">
                {(editions ?? []).filter((e) => e.storybook_id === b.id).map((e) => (
                  <li key={e.number} className="flex flex-wrap items-center gap-2">Edition {e.number} <StatusPill status={editionState(e, now)} />{e.approved_at && ACCESS_LABEL[e.access]}</li>
                ))}
                {!(editions ?? []).some((e) => e.storybook_id === b.id) && <li>Sample story only</li>}
              </ul>
            </td>
            <td className="px-4 py-3">{counts.get(b.id)?.readers ?? 0}</td>
            <td className="px-4 py-3">{counts.get(b.id)?.finished ?? 0}</td>
            <td className="px-4 py-3">{counts.get(b.id)?.certificates ?? 0}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
