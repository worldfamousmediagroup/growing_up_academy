import { Container, PageHeader } from "@/components/ui";

export const metadata = { title: "Frequently asked questions" };

const FAQ = [
  ["What ages is Growing Up Academy for?", "Ages 7 to 17, in three divisions: Junior Division (7 to 9), Intermediate Division (10 to 13) and Senior Division (14 to 17). The Senior Division opens later."],
  ["Does my child need an email address?", "No. A parent creates the account and adds each child with a nickname. Children open the academy from your account and never sign in with an email."],
  ["Can my child talk to other children?", "No. There is no chat, no messaging and no public profile."],
  ["What is free?", "Charm School's first lessons, the free activities on this site and the book companion pages are free. Paid memberships unlock more programs as they are released."],
  ["How do badges work?", "Children complete lessons and real-world challenges. A parent or guardian confirms each challenge before a badge is awarded, so badges reflect real growth."],
  ["Is there AI in the children's area?", "No. Children do not chat with AI, and we do not send children's personal information to AI providers."],
  ["Can I delete my child's information?", "Yes. You can export or delete a child's information at any time from Settings in the parent dashboard."],
  ["Does it work on an iPad?", "Yes. The academy is designed for tablets first and also works on phones, laptops and desktops."],
  ["How do the books connect to the academy?", "Each Charm School Kids book has a QR code that opens a free companion page with activities for that story."],
];

export default function FaqPage() {
  return (
    <>
      <PageHeader eyebrow="Help" title="Frequently asked questions" />
      <Container className="max-w-3xl space-y-3 py-14">
        {FAQ.map(([q, a]) => (
          <details key={q} className="group rounded-2xl bg-white p-5 shadow-card ring-1 ring-navy/5">
            <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-lg font-bold">
              {q}
              <span aria-hidden="true" className="text-gold-deep transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 text-ink-soft">{a}</p>
          </details>
        ))}
      </Container>
    </>
  );
}
