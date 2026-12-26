import { TabHeader } from "@/components/gua/ui";
import { BookCard } from "./book-card";
import { getShelfBooks } from "./digital-library";

/** The books that go with a course, on the course's own page. Nothing shows when there are none. */
export async function CourseBooks({ token, course }: { token: string; course: string }) {
  const books = (await getShelfBooks(token)).filter((b) => b.courses.includes(course) && b.cover && b.access !== "locked").slice(0, 3);
  if (books.length === 0) return null;
  return (
    <section aria-labelledby="course-books">
      <TabHeader icon="storybook" id="course-books">Books for this course</TabHeader>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{books.map((b) => <li key={b.id}><BookCard book={b} /></li>)}</ul>
    </section>
  );
}
