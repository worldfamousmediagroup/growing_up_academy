import { ContactForm } from "@/components/contact-form";
import { Card, Container, PageHeader } from "@/components/ui";

export const metadata = { title: "Contact us" };

export default function ContactPage() {
  return (
    <>
      <PageHeader eyebrow="Contact" title="We would love to hear from you.">
        Questions about the academy, your account, privacy or the books. A real person on our team reads every message.
      </PageHeader>
      <Container className="grid gap-8 py-14 lg:grid-cols-[2fr_1fr]">
        <Card>
          <ContactForm />
        </Card>
        <div className="space-y-4 text-ink-soft">
          <h2 className="text-xl text-ink">Privacy requests</h2>
          <p>
            Parents can review, export or delete their child&apos;s information at any time from Settings in the parent
            dashboard. You can also choose &quot;Privacy or my child&apos;s data&quot; above and we will help.
          </p>
          <h2 className="pt-2 text-xl text-ink">Children</h2>
          <p>This form is for grown-ups. Children should ask a parent or guardian to contact us for them.</p>
        </div>
      </Container>
    </>
  );
}
