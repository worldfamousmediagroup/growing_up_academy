import { StoryReader } from "@/components/storybook/reader";
import { bookFiles } from "@/lib/library";
import { parsePages, parseQuiz } from "@/lib/storybook";
import { loadEdition } from "../load";

export const metadata = { title: "Book preview" };

/** The same reader children use, on any edition. Nothing is saved. */
export default async function BookPreview({ params }: { params: Promise<{ slug: string; edition: string }> }) {
  const { supabase, book, row, pages, activities } = await loadEdition(params);
  const [{ data: files }, { data: characters }] = await Promise.all([
    supabase.storage.from("books").list(`${book.slug}/${row.number}`, { limit: 200, search: ".mp3" }),
    supabase.from("characters").select("slug, name, signature_color"),
  ]);
  const readable = parsePages(pages);
  async function nothing() {
    "use server";
  }
  return (
    <div data-student-root>
      <StoryReader
        title={book.title}
        isSample={false}
        pages={readable}
        characters={(characters ?? []).map((c) => ({ slug: c.slug, name: c.name, color: c.signature_color }))}
        startPage={1}
        quizHref={`/admin/books/${book.slug}`}
        challengeHref={null}
        exitHref={`/admin/books/${book.slug}`}
        save={nothing}
        book={{
          files: bookFiles(book.slug, row.number),
          cover: { file: row.cover_file ?? "cover.webp", alt: row.cover_alt },
          pageCount: readable.length,
          audio: (files ?? []).map((f) => f.name),
          quizzes: activities.map(parseQuiz).filter((q) => q !== null),
          tried: [],
          solved: [],
          readerName: "Student name",
          earnedAt: null,
        }}
      />
    </div>
  );
}
