import Link from "next/link";
import { Container, PageHeader } from "@/components/ui";
import { getPrograms } from "@/lib/catalog";

export const metadata = { title: "Educational Programs", description: "Every Growing Up Academy program, from Charm School to Money Masters and Preparing for Life." };

export default async function ProgramsPage() {
  const programs = await getPrograms();
  return (
    <>
      <PageHeader eyebrow="Educational programs" title="Lessons for every stage of growing up.">
        Charm School is open now. Every other program is listed here so you can see where the academy is heading; each one
        opens only when its lessons are written, reviewed by educators and approved.
      </PageHeader>
      <Container className="grid gap-5 py-14 md:grid-cols-2">
        {programs.map((p) => (
          <Link key={p.slug} href={`/programs/${p.slug}`} className="group flex gap-4 rounded-[--radius-card] bg-white p-6 shadow-card ring-1 ring-navy/5">
            <span aria-hidden className="mt-1 size-4 shrink-0 rounded-full" style={{ background: p.accent_color }} />
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">
                {p.release_state === "available" ? "Open now" : "Coming later"} · {p.divisions.map((d) => d.name.replace(" Division", "")).join(", ")}
              </p>
              <h2 className="mt-1 text-2xl group-hover:underline">{p.name}</h2>
              <p className="mt-1 text-ink-soft">{p.summary}</p>
            </div>
          </Link>
        ))}
      </Container>
    </>
  );
}
