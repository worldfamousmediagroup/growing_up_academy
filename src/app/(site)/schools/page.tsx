import { ContactForm } from "@/components/contact-form";
import { Card, Container, Notice, PageHeader } from "@/components/ui";

export const metadata = { title: "For schools and organizations" };

const IDEAS = [
  ["Classrooms", "Short lessons on manners, kindness, confidence and digital safety that fit a morning meeting."],
  ["After-school programs", "Real-world challenges and badges that clubs, camps and mentoring groups can work through together."],
  ["Homeschool groups", "A structured life-skills path that families can follow at home and share as a group."],
];

export default function SchoolsPage() {
  return (
    <>
      <PageHeader eyebrow="Schools and organizations" title="Bring life skills to your classroom.">
        We are planning versions of Growing Up Academy for schools, after-school programs, homeschool groups and youth
        organizations. Tell us what you need and we will keep you informed.
      </PageHeader>
      <Container className="space-y-10 py-14">
        <Notice>
          School and organization accounts are not available yet. Sending this form adds you to our list, and it does not
          create an account or a commitment.
        </Notice>
        <div className="grid gap-4 md:grid-cols-3">
          {IDEAS.map(([title, text]) => (
            <Card key={title}>
              <h2 className="text-xl">{title}</h2>
              <p className="mt-2 text-ink-soft">{text}</p>
            </Card>
          ))}
        </div>
        <Card className="max-w-3xl">
          <h2 className="mb-5 text-2xl">School inquiry</h2>
          <ContactForm schoolFields />
        </Card>
      </Container>
    </>
  );
}
