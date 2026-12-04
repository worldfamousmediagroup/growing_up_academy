import type { ReactNode } from "react";
import { Container, Notice, PageHeader } from "@/components/ui";

/** Layout for legal pages. Every one is a draft until a lawyer has reviewed it. */
export function LegalDraft({ title, updated, sections }: { title: string; updated: string; sections: [string, ReactNode][] }) {
  return (
    <>
      <PageHeader eyebrow="Legal" title={title}>
        Draft dated {updated}.
      </PageHeader>
      <Container className="max-w-3xl space-y-8 py-14">
        <Notice tone="warning">
          <strong>Draft for legal review.</strong> This text has not yet been reviewed by a lawyer and is not final. It
          describes how the platform is built today and will be revised before launch.
        </Notice>
        {sections.map(([heading, body]) => (
          <section key={heading} className="space-y-3 text-ink-soft">
            <h2 className="text-2xl text-ink">{heading}</h2>
            {body}
          </section>
        ))}
      </Container>
    </>
  );
}
