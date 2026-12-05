import { ButtonLink, Card, Container, PageHeader } from "@/components/ui";

export const metadata = { title: "How It Works" };

const steps = [
  ["A parent creates the family account", "Parents sign up, read our children's privacy notice and give consent. Children never create their own accounts."],
  ["Add each child, with only a nickname", "Choose a nickname, an avatar and a birth year. That's all we ask, and the academy places each child in the right age division."],
  ["Hand over the tablet", "Open a child's profile on your device. They explore the academy campus, read stories and play learning games. Parent pages stay locked behind your password."],
  ["Take on real-world challenges", "Lessons lead to challenges like holding the door for someone or setting the table. Children mark a challenge ready when they have done it."],
  ["You confirm, they celebrate", "You review each challenge, add an encouraging note, and approve it or suggest a little more practice. Badges arrive when the work is real."],
  ["Grow up with the academy", "As children get older they move into new divisions and programs, and every badge and certificate comes with them."],
];

export default function HowItWorksPage() {
  return (
    <>
      <PageHeader eyebrow="How it works" title="Learn it. Live it. Celebrate it." />
      <Container className="py-14">
        <ol className="grid gap-5 md:grid-cols-2">
          {steps.map(([title, text], i) => (
            <li key={title}>
              <Card className="h-full">
                <span className="bg-metallic-gold inline-flex size-9 items-center justify-center rounded-full font-bold text-midnight">{i + 1}</span>
                <h2 className="mt-3 text-2xl">{title}</h2>
                <p className="mt-2 text-ink-soft">{text}</p>
              </Card>
            </li>
          ))}
        </ol>
        <ButtonLink href="/get-started" variant="gold" className="mt-10">
          Get Started Free
        </ButtonLink>
      </Container>
    </>
  );
}
