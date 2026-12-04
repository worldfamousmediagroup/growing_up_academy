import Link from "next/link";
import { Card, Container, PageHeader } from "@/components/ui";
import { BRAND } from "@/lib/brand";

export const metadata = { title: "Charm School Kids" };

export default function CharmSchoolKidsPage() {
  return (
    <>
      <PageHeader eyebrow="Our publishing franchise" title="Charm School Kids">
        The original illustrated book and character franchise inside Growing Up Academy: the home of the Charm Crew, the
        Charm School program and {BRAND.series}.
      </PageHeader>
      <Container className="grid gap-5 py-14 md:grid-cols-3">
        {[
          ["/books", "The book series", "Five illustrated books, from The First Class to Leaders of Tomorrow."],
          ["/charm-crew", "The Charm Crew", "Jordan, Maya, Cameron, Sofia, Elijah and their mentor, Ms. Grace."],
          ["/handbook", BRAND.handbook, "One hundred real-world challenges across ten badges."],
        ].map(([href, title, text]) => (
          <Link key={href} href={href} className="group">
            <Card className="h-full">
              <h2 className="text-2xl group-hover:underline">{title}</h2>
              <p className="mt-2 text-ink-soft">{text}</p>
            </Card>
          </Link>
        ))}
      </Container>
    </>
  );
}
