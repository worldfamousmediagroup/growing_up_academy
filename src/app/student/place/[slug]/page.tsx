import Link from "next/link";
import { notFound } from "next/navigation";
import { SpeechBubble, type AnyCrewSlug } from "@/components/crew";
import { EA_CENTER_GUIDE, EA_PROGRAM_HOSTS } from "@/lib/every-ability-crew";
import { ButtonLink, SampleLabel } from "@/components/ui";
import { Icon, type IconName } from "@/components/gua/icons";
import { requireChild } from "@/lib/auth";
import { BRAND } from "@/lib/brand";
import { ClosedBuilding } from "@/components/closed-building";
import { getCampus, getEveryAbility } from "@/lib/student";
import { isFlagOn } from "@/lib/catalog";
import { createPublicClient } from "@/lib/supabase/server";

// Who greets the child in each building, and what they say (draft wording).
const GUIDES: Record<string, [AnyCrewSlug, string]> = {
  "welcome-hall": ["ms-grace", "Welcome to Growing Up Academy! Every great day starts with our pledge."],
  "charm-school": ["ms-grace", "Come on in! Here we practise manners, kindness and respect."],
  "dining-etiquette-hall": ["sofia", "Pull up a chair! Let's learn the best table manners."],
  "storybook-library": ["maya", "I love this place! Pick a book and we'll read it together."],
  "achievement-hall": ["jordan", "Real-world challenges live here. Ready to earn a badge?"],
  "trophy-room": ["sofia", "Look at everything you've earned! Shiny!"],
  "money-lab": ["cameron", "Coins, jars and big goals! Let's learn how money works."],
  "confidence-center": ["elijah", "I used to feel shy too. Let's be brave together!"],
  "emotional-intelligence-center": ["maya", "Every feeling has a name. Let's learn them together!"],
  "independence-workshop": ["sofia", "I can do it myself! Let's learn some everyday skills."],
  "growth-tower": ["elijah", "Not yet doesn't mean never! Let's grow our brains together."],
  "kindness-garden": ["maya", "Kindness grows when we share it. Let's help our community bloom!"],
  "safety-station": ["ms-grace", "Safe and smart, that's us! Let's practise staying safe."],
  "friendship-lounge": ["maya", "Friends make everything better. Come on in!"],
  "wellness-center": ["sofia", "Strong bodies, happy minds! Let's build healthy habits."],
  "entrepreneur-center": ["cameron", "Got a big idea? Let's turn it into a business!"],
  "leadership-hall": ["jordan", "Leaders help others shine. Let's lead together!"],
  "digital-safety-center": ["jordan", "Screens are fun when we're safe and kind. Let's learn how!"],
  "every-ability-center": EA_CENTER_GUIDE,
  "graduation-auditorium": ["ms-grace", "One day you'll walk across this stage. I can't wait!"],
};

export default async function PlacePage({ params }: { params: Promise<{ slug: string }> }) {
  const { token, child } = await requireChild();
  const { slug } = await params;
  const { places, charm } = await getCampus({ premium: child.premium, token });
  const place = places.find((p) => p.slug === slug);
  if (!place) notFound();
  const supabase = createPublicClient();

  const [guide, line] = GUIDES[place.slug] ?? ["jordan", `Welcome to the ${place.name}!`];
  const header = (
    <div className="space-y-3">
      <Link href="/student/learning" className="gua-btn gua-btn-white gua-btn-sm">← Back to My Learning</Link>
      <h1 className="text-[2.4rem] tab:text-[3rem]">{place.name}</h1>
      {place.state === "open" ? (
        <SpeechBubble slug={guide} size={120}>{line}</SpeechBubble>
      ) : (
        <p className="text-lg text-ink-soft">{place.description}</p>
      )}
    </div>
  );

  if (place.state === "coming_later") {
    return <div className="space-y-6">{header}<p className="rounded-3xl bg-white p-8 text-center text-xl shadow-card">This building is still being built. Come back soon!</p></div>;
  }
  if (place.state === "locked") {
    return <div className="space-y-6">{header}<ClosedBuilding needs={place.needs} charm={charm} /></div>;
  }

  if (place.feature === "welcome") {
    return (
      <div className="space-y-6">
        {header}
        <div className="rounded-3xl bg-midnight p-8 text-center text-white shadow-card">
          <p className="text-sm font-bold uppercase tracking-widest text-gold-light">The Charm Crew pledge</p>
          {BRAND.pledge.map((line) => <p key={line} className="mt-3 font-display text-xl sm:text-2xl">{line}</p>)}
        </div>
        <ButtonLink href="/student/place/charm-school" variant="gold">Go to Charm School</ButtonLink>
      </div>
    );
  }

  if (place.feature === "library") {
    const [{ data: books }, readerOn] = await Promise.all([
      supabase.from("storybooks").select("slug, title, book_number, summary, is_sample, storybook_pages(count)").order("book_number"),
      isFlagOn("storybook_engine"),
    ]);
    return (
      <div className="space-y-6">
        {header}
        <ul className="grid gap-4 sm:grid-cols-2">
          {(books ?? []).map((b) => (
            <li key={b.slug} className="rounded-3xl bg-white p-5 shadow-card">
              <p className="text-sm font-bold text-gold-deep">Book {b.book_number}</p>
              <h2 className="font-display text-2xl">{b.title}</h2>
              <p className="mt-1 text-ink-soft">{b.summary}</p>
              {readerOn && ((b.storybook_pages as unknown as { count: number }[])?.[0]?.count ?? 0) > 0 ? (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <ButtonLink href={`/student/book/${b.slug}`} variant="gold">Read this book</ButtonLink>
                  {b.is_sample && <SampleLabel>Sample story</SampleLabel>}
                </div>
              ) : (
                <div className="mt-2"><SampleLabel>Interactive reader coming soon</SampleLabel></div>
              )}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (place.feature === "graduation") {
    const { data } = await supabase.rpc("child_graduation", { token });
    const g = (data ?? { graduated: false, approved: 0, needed: 100, badges: 0, badges_total: 10, levels: [] }) as {
      graduated: boolean; approved: number; needed: number; badges: number; badges_total: number; levels: string[];
    };
    return (
      <div className="space-y-6">
        {header}
        {g.graduated ? (
          <div className="rounded-3xl bg-midnight p-8 text-center text-white shadow-card">
            <p className="font-display text-3xl text-gold-light">You are a Charm School Graduate!</p>
            <div className="mt-4"><ButtonLink href="/student/graduation" variant="gold">Open my graduation ceremony</ButtonLink></div>
          </div>
        ) : (
          <div className="space-y-4 rounded-3xl bg-white p-6 shadow-card">
            <p className="text-xl">Your graduation ceremony opens when you reach the <b>Gold level</b>: every challenge approved and all {g.badges_total} badges earned.</p>
            <Progress label="Challenges approved by your grown-up" value={g.approved} max={g.needed} />
            <Progress label="Badges earned" value={g.badges} max={g.badges_total} />
            <ul className="flex flex-wrap gap-3" aria-label="Levels">
              {[["bronze", "Bronze"], ["silver", "Silver"], ["gold", "Gold"]].map(([slug, name]) => (
                <li key={slug} className={`rounded-full px-4 py-2 font-bold ${g.levels.includes(slug) ? "bg-gold text-ink" : "bg-ivory text-ink-soft"}`}>
                  {g.levels.includes(slug) ? "★ " : ""}{name}
                </li>
              ))}
            </ul>
            <ButtonLink href="/student/achievements" variant="gold">Keep going with my challenges</ButtonLink>
          </div>
        )}
      </div>
    );
  }

  if (place.feature === "every_ability") {
    const [programs, on] = await Promise.all([getEveryAbility(child.premium), isFlagOn("every_ability")]);
    if (!on) return <div className="space-y-6">{header}<p className="rounded-3xl bg-white p-8 text-center text-xl shadow-card">This building is still being built. Come back soon!</p></div>;
    const { data: progress } = await supabase.rpc("child_progress", { token });
    const done = new Set(((progress ?? []) as { lesson_id: string; status: string }[]).filter((p) => p.status === "completed").map((p) => p.lesson_id));
    const tools: [string, IconName, string][] = [["/student/routines", "check", "My routines"], ["/student/stories", "storybook", "My social stories"], ["/student/talk", "wave", "My Talk Board"], ["/student/calm?from=%2Fstudent%2Fplace%2Fevery-ability-center", "lotus", "Calm Corner"]];
    return (
      <div className="space-y-6">
        {header}
        <p className="font-display text-xl text-navy">Different Abilities. Endless Possibilities.</p>
        <ul className="grid gap-4 sm:grid-cols-2 tab:grid-cols-4" aria-label="My tools">
          {tools.map(([href, icon, label]) => (
            <li key={href}>
              <Link href={href} className="gua-tile min-h-32 gap-2 p-4 text-center font-[family-name:var(--font-gua-display)] text-xl font-bold">
                <Icon name={icon} size={64} />{label}
              </Link>
            </li>
          ))}
        </ul>
        <SampleLabel>Draft lessons, waiting for educational review</SampleLabel>
        {programs.map((p) => (
          <section key={p.slug} aria-labelledby={`ea-${p.slug}`} className="space-y-4 rounded-3xl bg-white p-6 shadow-card" style={{ borderTop: `8px solid ${p.accent}` }}>
            <div>
              <h2 id={`ea-${p.slug}`} className="font-display text-3xl text-navy">{p.name}</h2>
              <p className="text-ink-soft">{p.summary}</p>
            </div>
            {EA_PROGRAM_HOSTS[p.slug] && <SpeechBubble slug={EA_PROGRAM_HOSTS[p.slug][0]} size={96}>{EA_PROGRAM_HOSTS[p.slug][1]}</SpeechBubble>}
            {p.courses.map((c) => (
              <div key={c.id}>
                <h3 className="text-xl font-bold">{c.title}</h3>
                <ol className="mt-2 space-y-3">
                  {c.lessons.map((l, i) => (
                    <li key={l.id}>
                      {l.open ? (
                        <Link href={`/student/lesson/${l.id}`} className="flex min-h-16 items-center gap-4 rounded-[1.25rem] bg-gua-soft-blue/60 p-4 ring-[3px] ring-transparent transition hover:-translate-y-0.5 hover:ring-gua-baby">
                          <span className={`grid size-11 shrink-0 place-items-center rounded-full font-bold ${done.has(l.id) ? "bg-gua-success text-white" : "bg-gua-soft-blue text-gua-academy"}`}>{done.has(l.id) ? "✓" : i + 1}</span>
                          <span className="flex-1">
                            <span className="block text-lg font-bold">{l.kind === "story" && <span aria-hidden="true">📖 </span>}{l.title}</span>
                            <span className="text-sm text-ink-soft">{l.kind === "story" ? "Social story" : `${l.minutes} minutes`}{done.has(l.id) ? " · Finished!" : ""}</span>
                          </span>
                        </Link>
                      ) : (
                        <div className="flex min-h-16 items-center gap-4 rounded-2xl bg-ivory/60 p-4 text-ink-soft">
                          <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-white">🔒</span>
                          <span className="flex-1"><span className="block text-lg font-bold">{l.title}</span><span className="text-sm">Ask your grown-up</span></span>
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </section>
        ))}
        <ButtonLink href="/student/achievements#badge-everyday-champion" variant="gold">See my Every Ability challenges</ButtonLink>
      </div>
    );
  }

  if (place.feature === "achievements") {
    return <div className="space-y-6">{header}<ButtonLink href="/student/achievements" variant="gold">See my challenges</ButtonLink></div>;
  }
  if (place.feature === "trophies") {
    return <div className="space-y-6">{header}<ButtonLink href="/student/trophies" variant="gold">Open my trophy room</ButtonLink></div>;
  }

  // A program building: its courses and lessons, with this child's progress.
  const { data: program } = await supabase.from("programs").select("id").eq("slug", place.program?.slug ?? "").maybeSingle();
  const [{ data: courses }, { data: progress }, { data: badge }] = await Promise.all([
    supabase.from("courses").select("id, title, summary, lessons(id, title, summary, estimated_minutes, sort_order, is_sample)").eq("program_id", program?.id ?? "").order("sort_order"),
    supabase.rpc("child_progress", { token }),
    // A program's own challenge badge, if it has one (Charm School's handbook has its own hall).
    supabase.from("badges").select("slug, name, achievement_programs!inner(slug, program_id)").eq("achievement_programs.program_id", program?.id ?? "").neq("achievement_programs.slug", "charm-school-handbook").limit(1).maybeSingle(),
  ]);
  const done = new Set(((progress ?? []) as { lesson_id: string; status: string }[]).filter((p) => p.status === "completed").map((p) => p.lesson_id));
  return (
    <div className="space-y-6">
      {header}
      {place.program?.slug === "money-masters" && (
        <div className="flex flex-wrap items-center gap-4 rounded-3xl bg-teal p-6 text-white shadow-card">
          <span aria-hidden="true" className="text-6xl">🪙</span>
          <div className="flex-1">
            <p className="font-display text-2xl">Coin Jar Challenge</p>
            <p>Earn pretend coins, sort them into jars, shop, save and share.</p>
          </div>
          <ButtonLink href="/student/money-lab" variant="gold">Play the simulator</ButtonLink>
        </div>
      )}
      {(courses ?? []).length === 0 && <p className="rounded-3xl bg-white p-8 text-center text-xl shadow-card">Lessons for this building are on the way!</p>}
      {(courses ?? []).map((c) => (
        <section key={c.id} className="rounded-3xl bg-white p-6 shadow-card">
          <h2 className="font-display text-2xl">{c.title}</h2>
          <p className="text-ink-soft">{c.summary}</p>
          <ol className="mt-4 space-y-3">
            {(c.lessons ?? []).sort((a, b) => a.sort_order - b.sort_order).map((l, i) => (
              <li key={l.id}>
                <Link href={`/student/lesson/${l.id}`} className="flex min-h-16 items-center gap-4 rounded-[1.25rem] bg-gua-soft-blue/60 p-4 ring-[3px] ring-transparent transition hover:-translate-y-0.5 hover:ring-gua-baby">
                  <span className={`grid size-11 shrink-0 place-items-center rounded-full font-bold ${done.has(l.id) ? "bg-gua-success text-white" : "bg-gua-soft-blue text-gua-academy"}`}>
                    {done.has(l.id) ? "✓" : i + 1}
                  </span>
                  <span className="flex-1">
                    <span className="block text-lg font-bold">{l.title}</span>
                    <span className="text-sm text-ink-soft">{l.estimated_minutes} minutes{done.has(l.id) ? " · Finished!" : ""}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
      {badge && (
        <div className="flex flex-wrap items-center gap-4 rounded-3xl bg-midnight p-6 text-white shadow-card">
          <span aria-hidden="true" className="text-5xl">🏅</span>
          <div className="flex-1">
            <p className="text-sm font-bold uppercase tracking-widest text-gold-light">Real-world challenges</p>
            <p className="font-display text-2xl">{badge.name}</p>
          </div>
          <ButtonLink href={`/student/achievements#badge-${badge.slug}`} variant="gold">See the challenges</ButtonLink>
        </div>
      )}
    </div>
  );
}

function Progress({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = Math.min(100, Math.round((value / Math.max(max, 1)) * 100));
  return (
    <div>
      <p className="flex justify-between font-bold"><span>{label}</span><span>{value} of {max}</span></p>
      <div className="mt-1 h-4 overflow-hidden rounded-full bg-ivory" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
        <div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
