import Link from "next/link";
import { CrewCharacter, CrewLineup, type CrewSlug } from "@/components/crew";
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
      {/* Hero: a bright day on campus with the Charm Crew */}
      <section className="kid-zone relative overflow-hidden bg-[linear-gradient(180deg,#7fcbff_0%,#bfe8ff_55%,#e9f8ff_100%)]">
        <svg viewBox="0 0 1600 600" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-48 w-full sm:h-64" aria-hidden="true">
          <path d="M0 300 Q 400 180 800 280 T 1600 240 V600 H0 Z" fill="#A8DF7A" />
          <path d="M0 420 Q 500 330 1000 420 T 1600 400 V600 H0 Z" fill="#7CC653" />
        </svg>
        <div aria-hidden="true" className="absolute right-[8%] top-10 size-24 rounded-full bg-[#FFD54A] shadow-[0_0_0_18px_rgba(255,213,74,0.25)]" />
        {[["left-[6%] top-12 w-40"], ["left-[40%] top-6 w-28"], ["right-[24%] top-28 w-36"]].map(([c]) => (
          <div key={c} aria-hidden="true" className={`absolute h-10 rounded-full bg-white/90 ${c}`} />
        ))}
        <Container className="relative grid items-center gap-6 pt-10 md:grid-cols-[1fr_1.05fr] md:pt-12">
          <div className="pb-10 md:pb-28">
            <div className="inline-block rounded-2xl bg-midnight p-2 shadow-card"><Logo width={170} priority /></div>
            <h1 className="mt-6 text-5xl leading-[1.02] text-navy sm:text-6xl md:text-5xl lg:text-6xl xl:text-7xl">{BRAND.headline}</h1>
            <p className="mt-5 max-w-xl text-lg font-semibold text-navy/80 sm:text-xl">{BRAND.supporting}</p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/get-started" className="kid-btn kid-btn-sun">Start Learning</Link>
              <Link href="/how-it-works" className="kid-btn kid-btn-sky">Explore the Academy</Link>
            </div>
            <p className="mt-6 text-sm font-semibold text-navy/70">{BRAND.mission}</p>
          </div>
          <div className="relative flex justify-center pb-6 md:pb-20">
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-3xl bg-white px-4 py-2 text-center text-base font-semibold text-royal shadow-card kid-font">
              Hi! We&apos;re the Charm Crew. Come learn with us!
            </div>
            <CrewLineup size={190} className="mt-16 max-w-full" />
          </div>
        </Container>
        <p className="absolute bottom-2 right-3 rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-bold text-ink-soft">Draft character art</p>
      </section>

      {/* How it works */}
      <section className="kid-zone bg-[#FFF7DF] py-16 sm:py-20">
        <Container>
          <Eyebrow>How it works</Eyebrow>
          <h2 className="mt-2 max-w-2xl text-4xl text-navy sm:text-5xl">Learn it on screen. Live it at home. Celebrate it together.</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {([
              ["1", "Learn", "Children explore illustrated lessons, stories and games with the Charm Crew, at their own age level.", "maya", "#E8735A"],
              ["2", "Do", "Each lesson leads to a real-world challenge, like setting the dinner table or sharing something they enjoy.", "cameron", "#2E9C93"],
              ["3", "Celebrate", "A parent confirms the challenge was done. Children earn collectible badges for real growth, not screen time.", "sofia", "#D9A441"],
            ] as [string, string, string, CrewSlug, string][]).map(([n, title, text, who, color]) => (
              <div key={n} className="relative overflow-hidden rounded-[2rem] border-4 bg-white p-6 pr-28 shadow-card" style={{ borderColor: `${color}55` }}>
                <span className="kid-font inline-flex size-12 items-center justify-center rounded-full text-2xl font-bold text-white" style={{ background: color }}>{n}</span>
                <h3 className="mt-4 text-3xl" style={{ color }}>{title}</h3>
                <p className="mt-2 text-ink-soft">{text}</p>
                <div className="absolute -bottom-3 right-2" aria-hidden="true"><CrewCharacter slug={who} size={150} mood={n === "3" ? "cheer" : "happy"} wave={n === "1"} /></div>
              </div>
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
      <section className="kid-zone py-16 sm:py-20">
        <Container>
          <Eyebrow>Educational programs</Eyebrow>
          <h2 className="mt-2 max-w-3xl text-3xl sm:text-4xl">One academy, a lifetime of lessons.</h2>
          <p className="mt-4 max-w-2xl text-lg text-ink-soft">
            Charm School is open now. More programs join the academy over time, so children keep growing from manners and
            kindness to money skills, leadership and independence.
          </p>
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {available.map((p) => (
              <Link key={p.slug} href={`/programs/${p.slug}`} className="group rounded-[2rem] p-6 text-white shadow-card transition hover:-translate-y-1" style={{ background: p.accent_color }}>
                <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-ink">Open now</span>
                <h3 className="mt-4 text-3xl group-hover:underline">{p.name}</h3>
                <p className="mt-2 font-semibold text-white/90">{p.summary}</p>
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
      <section className="kid-zone bg-[linear-gradient(135deg,#5B2A86,#3b6fd8)] py-16 text-white sm:py-20">
        <Container>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-gold-light">Grows with your child</p>
          <h2 className="mt-2 text-3xl sm:text-4xl">Three age divisions, one academy.</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {divisions.map((d) => (
              <div key={d.slug} className="rounded-[2rem] bg-white/12 p-6 ring-2 ring-white/25">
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
      <section className="kid-zone bg-midnight py-16 text-white sm:py-20">
        <Container className="text-center">
          <div className="mb-6 flex justify-center" aria-hidden="true"><CrewCharacter slug="ms-grace" size={170} wave /></div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-gold-light">The Charm Crew Pledge</p>
          <blockquote className="mx-auto mt-5 max-w-3xl font-display text-2xl leading-snug sm:text-3xl">
            {BRAND.pledge.map((line) => (
              <p key={line} className="mt-3 first:mt-0">
                {line}
              </p>
            ))}
          </blockquote>
          <Link href="/get-started" className="kid-btn kid-btn-sun mt-10">Start Learning</Link>
        </Container>
      </section>
    </>
  );
}
