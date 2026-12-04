import { ButtonLink, Card, Container, Eyebrow, PageHeader } from "@/components/ui";

export const metadata = { title: "For parents" };

const PROMISES = [
  ["You create every account", "Children never sign up on their own and never need an email address. You add your child after giving consent."],
  ["Nicknames, not names", "Children use a first name or nickname and a character avatar. No photos, no voice recordings, no location."],
  ["No chat, no strangers", "There is no messaging and no public profile. Children cannot contact other children or adults."],
  ["No ads, no upsells to children", "We do not show advertising, and children never see prices or upgrade buttons."],
  ["You approve real-world growth", "When your child completes a real-world challenge, you confirm it before a badge is awarded."],
  ["Your data, your choice", "Export or delete your child's information whenever you like from your parent settings."],
];

const TOOLS = [
  ["Parent dashboard", "See lessons, badges and challenges waiting for your approval."],
  ["Achievement approvals", "Approve, ask for more practice, or add an encouraging note."],
  ["Family activity calendar", "Plan real-world challenges together, like setting the table on Sunday."],
  ["Parent resource center", "Conversation starters and guides to continue each lesson at home."],
];

export default function ParentsPage() {
  return (
    <>
      <PageHeader eyebrow="For parents and guardians" title="You stay in charge of your child's academy.">
        Growing Up Academy was designed for families first. Here is how it keeps your child safe and keeps you involved.
      </PageHeader>
      <Container className="py-14">
        <Eyebrow>Our promises</Eyebrow>
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {PROMISES.map(([title, text]) => (
            <Card key={title}>
              <h2 className="text-xl">{title}</h2>
              <p className="mt-2 text-ink-soft">{text}</p>
            </Card>
          ))}
        </div>
        <Eyebrow className="mt-14">Your tools</Eyebrow>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {TOOLS.map(([title, text]) => (
            <li key={title} className="rounded-2xl bg-ivory p-5 ring-1 ring-gold/30">
              <h3 className="text-lg">{title}</h3>
              <p className="mt-1 text-ink-soft">{text}</p>
            </li>
          ))}
        </ul>
        <div className="mt-12 flex flex-wrap gap-3">
          <ButtonLink href="/get-started" variant="gold">Create a parent account</ButtonLink>
          <ButtonLink href="/childrens-privacy" variant="secondary">Read the children&apos;s privacy notice</ButtonLink>
        </div>
      </Container>
    </>
  );
}
