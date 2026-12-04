import Link from "next/link";
import { Logo } from "@/components/logo";
import { TrueCharmDemo, DEMO_QUESTIONS } from "@/components/true-charm-demo";
import { ButtonLink, Card, Container, Eyebrow } from "@/components/ui";
import { BRAND } from "@/lib/brand";
import { getDivisions, getPlans, getPrograms, formatPrice } from "@/lib/catalog";

export default async function HomePage() {
  const [programs, divisions, plans] = await Promise.all([getPrograms(), getDivisions(), getPlans()]);
  const available = programs.filter((p) => p.release_state === "available");
  const coming = programs.filter((p) => p.release_state === "coming_later");

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-midnight text-white">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(201,162,39,0.22),transparent_60%)]" />
        <Container className="relative grid items-center gap-10 py-14 md:grid-cols-[1.05fr_1fr] md:py-20">
          <div className="order-2 md:order-1">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl">
              <span className="text-metallic-gold">{BRAND.headline}</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-platinum sm:text-xl">{BRAND.supporting}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/get-started" variant="gold">
                Start Learning
              </ButtonLink>
              <ButtonLink href="/how-it-works" variant="onDark">
                Explore the Academy
              </ButtonLink>
            </div>
            <p className="mt-6 text-sm text-silver">{BRAND.mission}</p>
          </div>
          <div className="order-1 flex justify-center md:order-2">
            <Logo width={520} priority className="max-w-full drop-shadow-[0_20px_60px_rgba(201,162,39,0.25)]" />
          </div>
        </Container>
      </section>

      {/* How it works */}
      <section className="py-16 sm:py-20">
        <Container>
          <Eyebrow>How it works</Eyebrow>
          <h2 className="mt-2 max-w-2xl text-3xl sm:text-4xl">Learn it on screen. Live it at home. Celebrate it together.</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              ["1", "Learn", "Children explore illustrated lessons, stories and games with the Charm Crew, at their own age level."],
              ["2", "Do", "Each lesson leads to a real-world challenge, like setting the dinner table or sharing something they enjoy."],
              ["3", "Celebrate", "A parent confirms the challenge was done. Children earn collectible badges for real growth, not screen time."],
            ].map(([n, title, text]) => (
              <Card key={n} className="relative">
                <span className="bg-metallic-gold inline-flex size-10 items-center justify-center rounded-full font-bold text-midnight">{n}</span>
                <h3 className="mt-4 text-2xl">{title}</h3>
                <p className="mt-2 text-ink-soft">{text}</p>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      {/* Try it */}
      <section className="bg-[linear-gradient(180deg,#efe7fa,#fbf7ee)] py-16 sm:py-20">
        <Container className="grid items-start gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <Eyebrow>Try it now, no sign-up</Eyebrow>
            <h2 className="mt-2 text-3xl sm:text-4xl">Which One Shows True Charm?</h2>
            <p className="mt-4 text-lg text-ink-soft">
              Our signature activity. Children choose the kind, respectful choice and learn why it matters. Wrong answers
              are just a chance to think again: there is no score and no shame.
            </p>
            <Link href="/free-activities" className="mt-6 inline-block font-bold text-royal underline underline-offset-4">
              More free activities
            </Link>
          </div>
          <TrueCharmDemo questions={DEMO_QUESTIONS} />
        </Container>
      </section>

      {/* Programs */}
      <section className="py-16 sm:py-20">
        <Container>
          <Eyebrow>Educational programs</Eyebrow>
          <h2 className="mt-2 max-w-3xl text-3xl sm:text-4xl">One academy, a lifetime of lessons.</h2>
          <p className="mt-4 max-w-2xl text-lg text-ink-soft">
            Charm School is open now. More programs join the academy over time, so children keep growing from manners and
            kindness to money skills, leadership and independence.
          </p>
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {available.map((p) => (
              <Link key={p.slug} href={`/programs/${p.slug}`} className="group rounded-(--radius-card) bg-midnight p-6 text-white shadow-lift">
                <span className="rounded-full bg-leaf px-3 py-1 text-xs font-bold text-midnight">Open now</span>
                <h3 className="mt-4 text-2xl group-hover:underline">{p.name}</h3>
                <p className="mt-2 text-platinum">{p.summary}</p>
              </Link>
            ))}
            {coming.slice(0, 5).map((p) => (
              <Link key={p.slug} href={`/programs/${p.slug}`} className="group rounded-(--radius-card) bg-white p-6 shadow-card ring-1 ring-navy/5">
                <span className="inline-block size-3 rounded-full" style={{ background: p.accent_color }} aria-hidden />
                <span className="ml-2 text-xs font-bold uppercase tracking-wide text-ink-soft">Coming later</span>
                <h3 className="mt-3 text-2xl group-hover:underline">{p.name}</h3>
                <p className="mt-2 text-ink-soft">{p.summary}</p>
              </Link>
            ))}
          </div>
          <ButtonLink href="/programs" variant="secondary" className="mt-8">
            See all {programs.length} programs
          </ButtonLink>
        </Container>
      </section>

      {/* Divisions */}
      <section className="bg-navy py-16 text-white sm:py-20">
        <Container>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-gold-light">Grows with your child</p>
          <h2 className="mt-2 text-3xl sm:text-4xl">Three age divisions, one academy.</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {divisions.map((d) => (
              <div key={d.slug} className="rounded-(--radius-card) bg-white/5 p-6 ring-1 ring-white/10">
                <p className="text-sm text-gold-light">
                  Ages {d.min_age} to {d.max_age}
                  {!d.is_launched && " · Coming later"}
                </p>
                <h3 className="mt-2 text-2xl">{d.name}</h3>
                <p className="mt-1 text-platinum">{d.tagline}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Books and handbook */}
      <section className="py-16 sm:py-20">
        <Container className="grid gap-6 lg:grid-cols-2">
          <Card className="p-8">
            <Eyebrow>Charm School Kids</Eyebrow>
            <h2 className="mt-2 text-3xl">Books you can hold, stories that come alive.</h2>
            <p className="mt-3 text-ink-soft">
              {BRAND.series} is a five-book illustrated series. Every printed book has a QR code that opens free companion
              activities online, with no account needed.
            </p>
            <ButtonLink href="/books" variant="secondary" className="mt-6">
              Storybook collection
            </ButtonLink>
          </Card>
          <Card className="p-8">
            <Eyebrow>{BRAND.handbook}</Eyebrow>
            <h2 className="mt-2 text-3xl">100 real-world challenges. 10 badges.</h2>
            <p className="mt-3 text-ink-soft">
              From saying please and thank you for a week to leading a family activity. Parents verify each challenge, and
              children grow from Charm Crew Member to Charm School Graduate.
            </p>
            <ButtonLink href="/handbook" variant="secondary" className="mt-6">
              About the handbook
            </ButtonLink>
          </Card>
        </Container>
      </section>

      {/* Parents promise */}
      <section className="bg-white py-16 sm:py-20">
        <Container>
          <Eyebrow>For parents</Eyebrow>
          <h2 className="mt-2 max-w-3xl text-3xl sm:text-4xl">Built to earn your trust.</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["No ads, no tracking", "We never show advertising to children or sell their information."],
              ["No chat, no strangers", "Children cannot message anyone. There are no public profiles."],
              ["No photos of your child", "Challenges are confirmed by you, never by photo or video."],
              ["No pressure to buy", "Children never see prices or upgrade prompts. Billing lives only in your account."],
              ["No streaks or rankings", "We celebrate real growth, not time on screen."],
              ["You stay in control", "Export or delete your family's data at any time."],
            ].map(([title, text]) => (
              <li key={title} className="rounded-2xl bg-ivory p-5">
                <p className="font-bold text-ink">{title}</p>
                <p className="mt-1 text-ink-soft">{text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Pricing preview */}
      <section className="py-16 sm:py-20">
        <Container>
          <Eyebrow>Membership</Eyebrow>
          <h2 className="mt-2 text-3xl sm:text-4xl">Start free. Upgrade when you are ready.</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map((plan) => {
              const price = plan.plan_prices?.find((p: { is_active: boolean }) => p.is_active);
              return (
                <Card key={plan.slug}>
                  <h3 className="text-xl">{plan.name}</h3>
                  <p className="mt-2 text-2xl font-bold text-royal">{price ? formatPrice(price.amount_cents, price.interval) : "Free"}</p>
                  <p className="mt-2 text-sm text-ink-soft">{plan.description}</p>
                </Card>
              );
            })}
          </div>
          <Link href="/pricing" className="mt-6 inline-block font-bold text-royal underline underline-offset-4">
            Compare plans
          </Link>
        </Container>
      </section>

      {/* Pledge */}
      <section className="bg-midnight py-16 text-white sm:py-20">
        <Container className="text-center">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-gold-light">The Charm Crew Pledge</p>
          <blockquote className="mx-auto mt-5 max-w-3xl font-display text-2xl leading-snug sm:text-3xl">
            {BRAND.pledge.map((line) => (
              <p key={line} className="mt-3 first:mt-0">
                {line}
              </p>
            ))}
          </blockquote>
          <ButtonLink href="/get-started" variant="gold" className="mt-10">
            Start Learning
          </ButtonLink>
        </Container>
      </section>
    </>
  );
}
