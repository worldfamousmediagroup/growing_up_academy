import { Card, Container, PageHeader } from "@/components/ui";
import { getDivisions } from "@/lib/catalog";

export const metadata = { title: "Age Divisions" };

const focus: Record<string, string[]> = {
  junior: ["Everyday manners", "Sharing and kindness", "Generosity and respect", "Basic responsibility", "Personal hygiene", "Understanding emotions", "Friendship", "Basic money skills", "Personal safety"],
  intermediate: ["Confidence and communication", "Integrity and leadership", "Emotional intelligence", "Financial literacy", "Digital citizenship", "Healthy friendships", "Independence and decision-making", "Accountability", "Entrepreneurship basics"],
  senior: ["Advanced financial literacy", "Entrepreneurship", "Career preparation", "Professional etiquette", "Job interviews", "Relationships and boundaries", "Goal-setting", "Preparing for adulthood"],
};

export default async function DivisionsPage() {
  const divisions = await getDivisions();
  return (
    <>
      <PageHeader eyebrow="Age divisions" title="An academy that grows with your child.">
        Each division has its own look and pace, designed for how children of that age learn. When a child moves up, all of
        their badges and progress move with them.
      </PageHeader>
      <Container className="grid gap-5 py-14 lg:grid-cols-3">
        {divisions.map((d) => (
          <Card key={d.slug}>
            <p className="text-sm font-bold text-gold-deep">
              Ages {d.min_age} to {d.max_age} {d.is_launched ? "" : "· Coming later"}
            </p>
            <h2 className="mt-2 text-2xl">{d.name}</h2>
            <p className="font-display text-lg text-royal">{d.tagline}</p>
            <ul className="mt-4 list-disc space-y-1 pl-5 text-ink-soft">
              {(focus[d.slug] ?? []).map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </Card>
        ))}
      </Container>
    </>
  );
}
