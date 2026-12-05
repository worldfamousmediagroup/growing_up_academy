import { notFound } from "next/navigation";
import { ButtonLink, Card, Container, PageHeader } from "@/components/ui";
import { getPrograms } from "@/lib/catalog";

export async function generateStaticParams() {
  const programs = await getPrograms();
  return programs.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const program = (await getPrograms()).find((p) => p.slug === slug);
  return program ? { title: program.name, description: program.summary } : {};
}

export default async function ProgramPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const program = (await getPrograms()).find((p) => p.slug === slug);
  if (!program) notFound();
  const open = program.release_state === "available";
  return (
    <>
      <PageHeader eyebrow={open ? "Open now" : "Coming later"} title={program.name}>
        {program.summary}
      </PageHeader>
      <Container className="grid gap-8 py-14 lg:grid-cols-[2fr_1fr]">
        <div>
          <h2 className="text-3xl">What children learn</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {program.topics.map((t) => (
              <li key={t} className="rounded-xl bg-white px-4 py-3 shadow-card ring-1 ring-navy/5">
                {t}
              </li>
            ))}
          </ul>
          {!open && (
            <p className="mt-6 text-ink-soft">
              This program is planned, not yet available. Topics may change as lessons are written and reviewed by educators.
            </p>
          )}
        </div>
        <Card>
          <h2 className="text-xl">At a glance</h2>
          <dl className="mt-4 space-y-3">
            <div>
              <dt className="text-sm text-ink-soft">Age divisions</dt>
              <dd className="font-bold">{program.divisions.map((d) => d.name).join(", ")}</dd>
            </div>
            <div>
              <dt className="text-sm text-ink-soft">On the campus</dt>
              <dd className="font-bold">{program.campus_location}</dd>
            </div>
            <div>
              <dt className="text-sm text-ink-soft">Membership</dt>
              <dd className="font-bold">{program.requires_premium ? "Premium" : "Included with free membership"}</dd>
            </div>
          </dl>
          {open && (
            <ButtonLink href="/get-started" variant="gold" className="mt-6 w-full">
              Get Started Free
            </ButtonLink>
          )}
        </Card>
      </Container>
    </>
  );
}
