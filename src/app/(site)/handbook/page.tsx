import { Card, Container, PageHeader } from "@/components/ui";
import { BRAND, ORIGINAL_BADGES } from "@/lib/brand";
import { getLevels } from "@/lib/catalog";

export const metadata = { title: "The Official Achievement Handbook" };

export default async function HandbookPage() {
  const levels = await getLevels();
  return (
    <>
      <PageHeader eyebrow="Charm School Kids" title={BRAND.handbook}>
        One hundred real-world challenges across ten badges. Children do them at home and in the community, and a parent or
        guardian confirms each one. No photos or videos of children are ever needed.
      </PageHeader>
      <Container className="py-14">
        <h2 className="text-3xl">Three levels of achievement</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {levels.map((l) => (
            <Card key={l.slug}>
              <p className="text-sm font-bold uppercase tracking-wide text-gold-deep">{l.name}</p>
              <h3 className="mt-1 text-2xl">{l.title}</h3>
              <p className="mt-2 text-ink-soft">
                {l.requires_all_badges ? `All ${l.required_verified} original achievements and all ten badges.` : `${l.required_verified} verified achievements.`}
              </p>
            </Card>
          ))}
        </div>
        <h2 className="mt-14 text-3xl">The ten original badges</h2>
        <p className="mt-2 text-ink-soft">Badges are released in stages, starting with Manners and Respect.</p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {ORIGINAL_BADGES.map(([name, text]) => (
            <li key={name} className="rounded-xl bg-white px-5 py-4 shadow-card">
              <p className="font-bold">{name}</p>
              <p className="text-ink-soft">{text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-ink-soft">Parents can adapt any challenge for disabilities, developmental differences, cultural practices or household circumstances.</p>
      </Container>
    </>
  );
}
