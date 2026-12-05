import { Container, PageHeader } from "@/components/ui";
import { FAQ } from "@/lib/faq";

export const metadata = { title: "Frequently asked questions" };

export default function FaqPage() {
  return (
    <>
      <PageHeader eyebrow="Help" title="Frequently asked questions" />
      <Container className="max-w-3xl space-y-3 py-14">
        {FAQ.map(([q, a]) => (
          <details key={q} className="gua-card group p-5">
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
