import { CREW, EA_CREW, CrewCharacter, CrewLineup, type CrewSlug, type EaCrewSlug } from "@/components/crew";
import { Card, Container, PageHeader, SampleLabel } from "@/components/ui";
import { getCharacters } from "@/lib/catalog";
import { BRAND } from "@/lib/brand";

export const metadata = { title: "Meet the Charm Crew" };

export default async function CharmCrewPage() {
  const characters = await getCharacters();
  const students = characters.filter((c) => c.role === "student" && !(c.slug in EA_CREW));
  const everyAbility = characters.filter((c) => c.slug in EA_CREW);
  const mentors = characters.filter((c) => c.role === "mentor");
  return (
    <>
      <PageHeader eyebrow="The Charm Crew" title="Five friends, one mentor, a lot of growing up.">
        The Charm Crew appear in every Charm School book, lesson and game. Each one is good at something and still learning
        something else, just like real children.
      </PageHeader>
      <div className="kid-zone bg-[linear-gradient(180deg,#bfe8ff,#e7f6d9)] pt-8"><CrewLineup size={170} /></div>
      <Container className="kid-zone py-14">
        <SampleLabel>Draft character art: final looks need the owner&apos;s approval</SampleLabel>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {students.map((c) => (
            <Card key={c.slug}>
              <div aria-hidden className="flex h-52 items-end justify-center rounded-2xl pt-3" style={{ background: `${c.signature_color}22` }}>
                {c.slug in CREW ? <CrewCharacter slug={c.slug as CrewSlug} size={190} wave /> : <span className="font-display text-5xl" style={{ color: c.signature_color }}>{c.name[0]}</span>}
              </div>
              <h2 className="mt-4 text-2xl">
                {c.name} <span className="text-base font-normal text-ink-soft">· age {c.age}</span>
              </h2>
              <p className="mt-1 text-ink-soft">{c.personality.join(", ")}.</p>
              <p className="mt-3">
                <span className="font-bold">Learning: </span>
                {c.growth_area}.
              </p>
            </Card>
          ))}
        </div>
        {mentors.map((m) => (
          <div key={m.slug} className="mt-8 flex flex-wrap items-end gap-6 rounded-(--radius-card) bg-midnight p-8 text-white shadow-card">
            {m.slug in CREW && <CrewCharacter slug={m.slug as CrewSlug} size={220} wave />}
            <div className="min-w-0 flex-1">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-gold-light">Academy mentor</p>
            <h2 className="mt-2 text-3xl">{m.name}</h2>
            <p className="mt-2 text-platinum">{m.personality.join(", ")}. She guides children through the Charm School program.</p>
            <blockquote className="mt-5 font-display text-2xl text-gold-light">“{BRAND.msGraceQuote}”</blockquote>
            </div>
          </div>
        ))}
        {everyAbility.length > 0 && (
          <section aria-labelledby="ea-crew" className="mt-14">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-royal">Every Ability</p>
            <h2 id="ea-crew" className="mt-2 text-3xl">Meet the Every Ability Crew</h2>
            <p className="mt-2 max-w-2xl text-ink-soft">
              Six more friends at the academy. Different abilities, endless possibilities. Each one is a whole person with
              things they love and things they are still learning.
            </p>
            <div className="mt-4"><SampleLabel>Draft character art: painted versions come later</SampleLabel></div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {everyAbility.map((c) => (
                <Card key={c.slug}>
                  <div aria-hidden className="flex h-52 items-end justify-center rounded-2xl pt-3" style={{ background: `${c.signature_color}33` }}>
                    <CrewCharacter slug={c.slug as EaCrewSlug} size={190} wave />
                  </div>
                  <h3 className="mt-4 text-2xl">
                    {c.name} <span className="text-base font-normal text-ink-soft">· age {c.age}</span>
                  </h3>
                  <p className="mt-1 text-ink-soft">{c.personality.join(", ")}.</p>
                  <p className="mt-3"><span className="font-bold">Helps us learn: </span>{c.growth_area}.</p>
                  {c.signature_quote && <p className="mt-3 font-display text-lg text-navy">“{c.signature_quote}”</p>}
                </Card>
              ))}
            </div>
          </section>
        )}
      </Container>
    </>
  );
}
