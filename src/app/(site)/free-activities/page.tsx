import { TrueCharmDemo, DEMO_QUESTIONS } from "@/components/true-charm-demo";
import { ButtonLink, Container, PageHeader, SampleLabel } from "@/components/ui";

export const metadata = { title: "Free activities" };

const HOME_CHALLENGES = [
  ["The Great Greeting", "Greet three people today with a smile, eye contact and a friendly hello."],
  ["Table Helper", "Help set the table for one family meal: plate, fork on the left, knife and spoon on the right."],
  ["Thank-You Note", "Write or draw a thank-you note for someone who helped you this week."],
];

export default function FreeActivitiesPage() {
  return (
    <>
      <PageHeader eyebrow="Free activities" title="Try the academy, no account needed.">
        A short True Charm game and three challenges to try at home together.
      </PageHeader>
      <Container className="space-y-10 py-14">
        <SampleLabel />
        <TrueCharmDemo questions={DEMO_QUESTIONS} />
        <section>
          <h2 className="text-3xl">Challenges to try at home</h2>
          <ul className="mt-5 grid gap-4 md:grid-cols-3">
            {HOME_CHALLENGES.map(([title, text]) => (
              <li key={title} className="rounded-[--radius-card] bg-white p-6 shadow-card">
                <h3 className="text-xl">{title}</h3>
                <p className="mt-2 text-ink-soft">{text}</p>
              </li>
            ))}
          </ul>
        </section>
        <ButtonLink href="/get-started" variant="gold">Start Learning for free</ButtonLink>
      </Container>
    </>
  );
}
