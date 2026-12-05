import Link from "next/link";
import type { ReactNode } from "react";
import { CrewCharacter, CrewLineup, type CrewSlug } from "@/components/crew";
import { Icon, type IconName } from "@/components/gua/icons";
import { AcademySky, Meadow } from "@/components/gua/scenery";
import { TrueCharmDemo, DEMO_QUESTIONS } from "@/components/true-charm-demo";
import { Container } from "@/components/ui";
import { BRAND } from "@/lib/brand";
import { formatPrice, type getDivisions, type getPlans, type Program } from "@/lib/catalog";
import { FAQ } from "@/lib/faq";

export type HomeViewData = {
  programs: Program[];
  divisions: Awaited<ReturnType<typeof getDivisions>>;
  plans: Awaited<ReturnType<typeof getPlans>>;
};

/** Section heading: an icon badge, a small label and the title. */
function SectionHead({ icon, label, title, children, center = false }: { icon: IconName; label: string; title: string; children?: ReactNode; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}>
      <p className={`flex items-center gap-2 text-lg text-gua-academy-soft ${center ? "justify-center" : ""}`}>
        <Icon name={icon} size={36} />
        {label}
      </p>
      <h2 className="mt-2 text-4xl sm:text-5xl">{title}</h2>
      {children && <p className="mt-4 text-lg sm:text-xl">{children}</p>}
    </div>
  );
}

const STEPS: [string, string, string, CrewSlug][] = [
  ["Learn", "Children explore illustrated lessons, stories and games with the Charm Crew, at their own age level.", "learning", "maya"],
  ["Do", "Each lesson leads to a real-world challenge, like setting the dinner table or sharing something they enjoy.", "target", "cameron"],
  ["Celebrate", "A parent confirms the challenge was done. Children earn badges for real growth, not screen time.", "trophy", "sofia"],
];

const PROMISES = [
  ["No ads, no tracking", "We never show advertising to children or sell their information."],
  ["No chat, no strangers", "Children cannot message anyone. There are no public profiles."],
  ["No photos of your child", "Challenges are confirmed by you, never by photo or video."],
  ["No pressure to buy", "Children never see prices or upgrade prompts. Billing lives only in your account."],
  ["No streaks or rankings", "We celebrate real growth, not time on screen."],
  ["You stay in control", "Export or delete your family's data at any time."],
];

export function HomeView({ data }: { data: HomeViewData }) {
  const { programs, divisions, plans } = data;
  const available = programs.filter((p) => p.release_state === "available");
  const coming = programs.filter((p) => p.release_state === "coming_later");

  return (
    <>
      {/* Hero (redesign brief section 10) */}
      <section className="gua-sky relative overflow-hidden">
        <AcademySky className="absolute inset-x-0 bottom-0 h-56 w-full sm:h-72" />
        <Container className="relative grid items-center gap-6 pt-10 md:grid-cols-[1fr_1fr] md:pt-14">
          <div className="pb-6 md:pb-32">
            <p className="inline-flex rounded-full bg-white/90 px-4 py-1 text-base text-gua-academy-soft shadow-[var(--shadow-gua-card)]">
              {BRAND.name} · {BRAND.tagline}
            </p>
            <h1 className="mt-5 text-5xl leading-[1.02] sm:text-6xl desk:text-7xl">Life Skills for Real-Life Success!</h1>
            <p className="mt-5 max-w-xl text-lg sm:text-xl">{BRAND.supporting}</p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/get-started" className="gua-btn">Get Started Free</Link>
              <Link href="/how-it-works" className="gua-btn gua-btn-white">Learn More</Link>
            </div>
          </div>
          <div className="relative flex min-w-0 justify-center pb-24 md:pb-32">
            <p className="gua-card absolute -top-2 left-1/2 w-[92%] max-w-md -translate-x-1/2 px-4 py-2 text-center text-lg">
              Hi! We&apos;re the Charm Crew. Come learn with us!
            </p>
            <div className="mt-16 tab:hidden"><CrewLineup size={100} /></div>
            <div className="mt-16 hidden tab:block"><CrewLineup size={180} /></div>
          </div>
        </Container>
        <p className="absolute bottom-2 right-3 rounded-full bg-white/85 px-2.5 py-0.5 text-xs font-bold">Draft character art</p>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="bg-white py-16 sm:py-20">
        <Container>
          <SectionHead icon="star" label="How it works" title="Learn it on screen. Live it at home. Celebrate it together." />
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map(([title, text, icon, who], i) => (
              <li key={title} className="gua-card relative overflow-hidden p-6 pr-28">
                <span className="flex items-center gap-3">
                  <span className="grid size-12 place-items-center rounded-full bg-gua-sun text-2xl font-bold">{i + 1}</span>
                  <Icon name={icon as IconName} size={44} />
                </span>
                <h3 className="mt-4 text-3xl">{title}</h3>
                <p className="mt-2">{text}</p>
                <div className="absolute -bottom-3 right-2" aria-hidden="true">
                  <CrewCharacter slug={who} size={140} mood={i === 2 ? "cheer" : "happy"} wave={i === 0} />
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* Personalized learning (My Growth Journey) */}
      <section className="gua-sky py-16 sm:py-20">
        <Container className="grid items-center gap-10 lg:grid-cols-2">
          <SectionHead icon="target" label="Personalized learning" title="A plan made for your child.">
            Answer five quick questions about your child&apos;s goals, comfort and schedule. The academy builds a weekly
            plan of lessons, books and real-world challenges, and you can change it at any time.
          </SectionHead>
          <ul className="gua-card space-y-1 p-6">
            {[
              ["Goals first", "Choose what matters to your family, like confidence, manners or managing feelings."],
              ["A weekly rhythm", "Pick the days and minutes that fit your family's week."],
              ["Comfort settings", "Calmer screens, larger text and read-aloud are free on every plan."],
              ["Check-ins, not scores", "Short weekly check-ins help you adjust the plan. There are no grades."],
            ].map(([title, text]) => (
              <li key={title} className="flex gap-4 border-b-2 border-gua-soft-blue py-3 last:border-b-0">
                <Icon name="check" size={40} />
                <span>
                  <span className="block text-xl font-bold">{title}</span>
                  <span className="block">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Charm School Kids: books and the handbook */}
      <section className="bg-white py-16 sm:py-20">
        <Container>
          <SectionHead icon="storybook" label={BRAND.franchise} title="Books you can hold, stories that come alive." />
          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <div className="gua-tile gua-tile-blue p-8">
              <Icon name="books" size={72} />
              <h3 className="text-3xl">Storybooks</h3>
              <p>
                {BRAND.series} is a five-book illustrated series. Every printed book has a QR code that opens free companion
                activities online, with no account needed.
              </p>
              <Link href="/books" className="gua-btn gua-btn-white gua-btn-sm mt-2">Storybook collection</Link>
            </div>
            <div className="gua-tile gua-tile-yellow p-8">
              <Icon name="trophy" size={72} />
              <h3 className="text-3xl">{BRAND.handbook}</h3>
              <p>
                100 real-world challenges and 10 badges. Parents verify each challenge, and children grow from Charm Crew
                Member to Charm School Graduate.
              </p>
              <Link href="/handbook" className="gua-btn gua-btn-white gua-btn-sm mt-2">About the handbook</Link>
            </div>
          </div>
        </Container>
      </section>

      {/* Programs */}
      <section className="gua-sky py-16 sm:py-20">
        <Container>
          <SectionHead icon="learning" label="Educational programs" title="One academy, a lifetime of lessons.">
            Children grow from manners and kindness to money skills, feelings, leadership and independence, starting with
            Charm School.
          </SectionHead>
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {available.slice(0, 6).map((p) => (
              <Link key={p.slug} href={`/programs/${p.slug}`} className="gua-card group p-6 transition hover:-translate-y-1">
                <span className="rounded-full bg-gua-sun px-3 py-1 text-sm font-bold">Open now</span>
                <h3 className="mt-4 text-3xl group-hover:underline">{p.name}</h3>
                <p className="mt-2">{p.summary}</p>
              </Link>
            ))}
            {coming.slice(0, Math.max(0, 6 - available.length)).map((p) => (
              <Link key={p.slug} href={`/programs/${p.slug}`} className="gua-card group p-6">
                <span className="inline-block size-3 rounded-full" style={{ background: p.accent_color }} aria-hidden />
                <span className="ml-2 text-sm font-bold uppercase tracking-wide text-gua-academy-soft">Coming later</span>
                <h3 className="mt-3 text-2xl group-hover:underline">{p.name}</h3>
                <p className="mt-2">{p.summary}</p>
              </Link>
            ))}
          </div>
          <Link href="/programs" className="gua-btn gua-btn-white mt-8">See all {programs.length} programs</Link>
        </Container>
      </section>

      {/* Every Ability */}
      <section className="bg-midnight py-16 text-white sm:py-20">
        <Container className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <p className="flex items-center gap-2 text-lg text-gold-light">
              <Icon name="lotus" size={36} />
              Every Ability
            </p>
            <h2 className="mt-2 text-4xl sm:text-5xl">Different Abilities. Endless Possibilities.</h2>
            <p className="mt-4 text-lg text-platinum sm:text-xl">
              Our inclusive division gives every child a way in: picture routines, social stories, talk boards and a Calm
              Corner, plus courses for everyday life, feelings and friendships. Accessibility settings are free on every plan.
            </p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {([
              ["Picture routines", "Step-by-step boards for mornings, bedtime and more.", "check"],
              ["Social stories", "Short stories that explain new situations ahead of time.", "storybook"],
              ["Talk boards", "Picture cards children can tap to say what they need.", "wave"],
              ["Calm Corner", "Breathing and quiet tools whenever a break helps.", "lotus"],
            ] as [string, string, IconName][]).map(([title, text, icon]) => (
              <li key={title} className="gua-card p-5">
                <Icon name={icon} size={48} />
                <h3 className="mt-2 text-2xl">{title}</h3>
                <p className="mt-1">{text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Games, challenges, achievements */}
      <section className="bg-white py-16 sm:py-20">
        <Container>
          <SectionHead icon="controller" label="Play, practice, achieve" title="Games, challenges and a real graduation." center />
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {([
              ["controller", "Learning games", "Picture quizzes and the Money Lab practice each lesson, with no timers, prizes or leaderboards.", "blue"],
              ["target", "Real-world challenges", "Every lesson ends with something to do at home. A grown-up confirms it was done.", "yellow"],
              ["mountain", "Badges and graduation", "Children collect badges and climb from Charm Crew Member to Charm School Graduate.", "blue"],
            ] as [IconName, string, string, "blue" | "yellow"][]).map(([icon, title, text, tone]) => (
              <div key={title} className={`gua-tile gua-tile-${tone} p-6`}>
                <Icon name={icon} size={88} />
                <h3 className="text-2xl">{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Try it */}
      <section className="gua-sky py-16 sm:py-20">
        <Container className="grid items-start gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <SectionHead icon="play" label="Try it now, no sign-up" title="Which One Shows True Charm?">
              Our signature activity. Children choose the kind, respectful choice and learn why it matters. Wrong answers are
              just a chance to think again: there is no score and no shame.
            </SectionHead>
            <Link href="/free-activities" className="gua-btn gua-btn-white gua-btn-sm mt-6">More free activities</Link>
          </div>
          <TrueCharmDemo questions={DEMO_QUESTIONS} />
        </Container>
      </section>

      {/* Age divisions */}
      <section className="bg-white py-16 sm:py-20">
        <Container>
          <SectionHead icon="family" label="Grows with your child" title="Three age divisions, one academy." />
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {divisions.map((d) => (
              <div key={d.slug} className="gua-card p-6">
                <p className="text-gua-academy-soft">
                  Ages {d.min_age} to {d.max_age}
                  {!d.is_launched && " · Coming later"}
                </p>
                <h3 className="mt-2 text-2xl">{d.name}</h3>
                <p className="mt-1">{d.tagline}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Parent benefits */}
      <section className="gua-sky py-16 sm:py-20">
        <Container>
          <SectionHead icon="family" label="For parents" title="Built to earn your trust." />
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PROMISES.map(([title, text]) => (
              <li key={title} className="gua-card flex gap-4 p-5">
                <Icon name="check" size={40} />
                <span>
                  <span className="block text-xl font-bold">{title}</span>
                  <span className="mt-1 block">{text}</span>
                </span>
              </li>
            ))}
          </ul>
          <Link href="/parents" className="gua-btn gua-btn-white gua-btn-sm mt-8">More for parents</Link>
        </Container>
      </section>

      {/* Subscription options */}
      <section className="bg-white py-16 sm:py-20">
        <Container>
          <SectionHead icon="star" label="Membership" title="Start free. Upgrade when you are ready." />
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map((plan) => {
              const price = plan.plan_prices?.find((p: { is_active: boolean }) => p.is_active);
              return (
                <div key={plan.slug} className={`gua-tile ${plan.is_free ? "gua-tile-yellow" : "gua-tile-blue"} items-start p-6 text-left`}>
                  <h3 className="text-2xl">{plan.name}</h3>
                  <p className="text-2xl font-bold text-gua-link">{price ? formatPrice(price.amount_cents, price.interval) : "Free"}</p>
                  <p>{plan.description}</p>
                </div>
              );
            })}
          </div>
          <Link href="/pricing" className="gua-btn gua-btn-white gua-btn-sm mt-8">Compare plans</Link>
        </Container>
      </section>

      {/* FAQ */}
      <section className="gua-sky relative pb-28 pt-16 sm:pt-20">
        <Meadow className="absolute inset-x-0 bottom-0 h-24 w-full" />
        <Container className="relative max-w-3xl">
          <SectionHead icon="wave" label="Questions" title="Questions parents ask" center />
          <div className="mt-8 space-y-3">
            {FAQ.slice(0, 5).map(([q, a]) => (
              <details key={q} className="gua-card group p-5">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-xl font-bold [&::-webkit-details-marker]:hidden">
                  {q}
                  <span aria-hidden="true" className="text-3xl transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3">{a}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 text-center">
            <Link href="/faq" className="gua-btn gua-btn-white gua-btn-sm">All questions</Link>
          </p>
        </Container>
      </section>

      {/* Pledge */}
      <section className="bg-midnight py-16 text-white sm:py-20">
        <Container className="text-center">
          <div className="mb-6 flex justify-center" aria-hidden="true"><CrewCharacter slug="ms-grace" size={170} wave /></div>
          <p className="text-lg text-gold-light">The Charm Crew Pledge</p>
          <blockquote className="mx-auto mt-5 max-w-3xl font-[family-name:var(--font-gua-display)] text-2xl leading-snug sm:text-3xl">
            {BRAND.pledge.map((line) => (
              <p key={line} className="mt-3 first:mt-0">{line}</p>
            ))}
          </blockquote>
          <Link href="/get-started" className="gua-btn mt-10">Get Started Free</Link>
        </Container>
      </section>
    </>
  );
}
