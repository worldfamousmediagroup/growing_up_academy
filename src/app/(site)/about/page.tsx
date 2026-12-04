import { Container, PageHeader } from "@/components/ui";
import { BRAND } from "@/lib/brand";

export const metadata = { title: "About Growing Up Academy" };

export default function AboutPage() {
  return (
    <>
      <PageHeader eyebrow="About us" title={BRAND.mission} />
      <Container className="prose-academy max-w-3xl space-y-5 py-14 text-lg text-ink-soft">
        <p>
          Growing Up Academy is an interactive academy for children and teenagers, ages 7 to 17. We teach the skills school
          rarely has time for: manners and kindness, confidence, money, emotions, staying safe online, independence and,
          later, preparing for work and adult life.
        </p>
        <p>
          Children learn through illustrated stories, games and short lessons, then practise what they learned in real life.
          A parent or guardian confirms each real-world challenge, and children earn collectible badges for genuine growth.
        </p>
        <p>
          Our first program is Charm School, home of the Charm Crew and the {BRAND.series} book series from our publishing
          franchise, Charm School Kids. More programs join the academy over time, so children can keep growing with us.
        </p>
        <div className="rounded-2xl bg-midnight p-6 text-center font-display text-2xl text-gold-light">
          {BRAND.motto.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      </Container>
    </>
  );
}
