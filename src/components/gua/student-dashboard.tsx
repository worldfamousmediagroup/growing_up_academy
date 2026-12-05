import Link from "next/link";
import { CrewCharacter, type CrewSlug } from "@/components/crew";
import { Icon, type IconName } from "@/components/gua/icons";
import { PaintedAcademySky, PaintedDiningScene } from "@/components/gua/scenery";
import { AcademyButton, CheckRow, GlassCard, ProgressBar, ShortcutTile, TabHeader } from "@/components/gua/ui";
import type { JourneyBar } from "@/lib/dashboard";

export type DashboardViewData = {
  nickname: string;
  lesson: { id: string; title: string; summary: string; program: string; programSlug: string } | null;
  started: boolean;
  goals: { id: string; title: string; achieved: boolean }[];
  bar: JourneyBar;
  /** Shown once a grown-up approves the plan, until the child has done the welcome. */
  welcomeWaiting: boolean;
  storybooksHref: string;
  /** Every Ability tools a grown-up turned on, such as routines and social stories. */
  tools?: { href: string; label: string; icon: IconName }[];
  /** Academy World (3D), only when the owner turned it on and the grown-up allows 3D. */
  worldHref?: string;
};

/** Which Charm Crew member hosts each program's lesson picture. */
const HOST: Record<string, CrewSlug> = {
  "charm-school": "jordan",
  "money-masters": "maya",
  "confidence-academy": "elijah",
  "young-entrepreneurs": "sofia",
  "emotional-intelligence": "maya",
  "leadership-academy": "sofia",
  "friendships-and-relationships": "cameron",
};

function LessonPicture({ programSlug }: { programSlug: string }) {
  const host = HOST[programSlug] ?? "jordan";
  const figure = (
    <div className="absolute inset-x-0 bottom-0 flex justify-center" aria-hidden="true">
      <CrewCharacter slug={host} size={190} mood="cheer" />
    </div>
  );
  if (programSlug === "charm-school") return <PaintedDiningScene />;
  return (
    <div className="relative size-full bg-gradient-to-b from-[#bfe9ff] to-[#fff4c5]">
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-b from-[#a5e870] to-[#6cc04a]" />
      {figure}
    </div>
  );
}

/**
 * The approved simplified student dashboard: greeting, one Continue Learning
 * card, up to three goals, four shortcuts and the Growth Journey bar.
 */
export function StudentDashboardView({ data }: { data: DashboardViewData }) {
  const { lesson, goals, bar } = data;
  return (
    <div className="space-y-5">
      {/* Greeting over the academy sky. */}
      <section aria-labelledby="welcome-heading" className="relative -mx-4 min-h-0 tab:-mx-6 tab:min-h-[220px] desk:mx-0 desk:min-h-[222px]">
        <PaintedAcademySky className="absolute inset-y-0 right-0 hidden h-full w-full tab:block tab:w-[62%] desk:w-full" />
        <div className="relative px-4 pt-2 tab:px-6 desk:px-1 desk:pt-[96px]">
          <h1 id="welcome-heading" className="text-[2.3rem] leading-none tab:text-[3rem] desk:text-[3.6rem]">
            Welcome, {data.nickname}! <span className="gua-wave align-[-0.1em]"><Icon name="wave" size={56} className="inline h-[1em] w-[1em]" /></span>
          </h1>
          <p className="mt-2 max-w-[26ch] text-lg font-bold tab:max-w-none tab:text-[1.55rem]">Let&apos;s learn, grow and get ready for life!</p>
        </div>
      </section>

      {data.welcomeWaiting && (
        <Link href="/student/welcome" className="gua-card flex min-h-20 items-center gap-4 border-gua-sun bg-gua-pale-yellow px-5 py-3 text-xl font-extrabold transition hover:-translate-y-0.5">
          <Icon name="storybook" size={52} />
          <span>
            Your adventure is ready!
            <span className="block text-base font-semibold text-gua-academy-soft">Tap to start your welcome.</span>
          </span>
        </Link>
      )}

      <div className="grid gap-5 tab:grid-cols-12">
        <GlassCard aria-labelledby="continue-heading" className="px-4 pb-5 pt-4 tab:col-span-12 tab:px-6 desk:col-span-7">
          <TabHeader icon="learning" id="continue-heading">Continue Learning</TabHeader>
          {lesson ? (
            <div className="grid items-center gap-5 tab:grid-cols-[minmax(0,0.95fr)_minmax(0,1.1fr)]">
              <div className="aspect-[3/2] overflow-hidden rounded-[1.5rem] border-4 border-white shadow-[0_6px_18px_rgb(16_45_128/0.15)]">
                <LessonPicture programSlug={lesson.programSlug} />
              </div>
              <div>
                <p className="font-[family-name:var(--font-gua-display)] text-[1.6rem] font-bold leading-tight text-gua-link tab:text-[1.85rem]">{lesson.program}</p>
                <h3 className="mt-0.5 text-[1.95rem] tab:text-[2.4rem]">{lesson.title}</h3>
                {lesson.summary && <p className="mt-2 text-[1.2rem] leading-snug text-gua-academy-soft tab:text-[1.4rem]">{lesson.summary}</p>}
                <AcademyButton href={`/student/lesson/${lesson.id}`} icon="play" className="mt-5 w-full tab:w-auto tab:min-w-64">
                  {data.started ? "Continue Lesson" : "Start Lesson"}
                </AcademyButton>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-start gap-4 py-2">
              <p className="text-xl">You have finished every lesson waiting for you. Amazing work! Pick something new to explore.</p>
              <AcademyButton href="/student/learning" icon="learning">Explore My Learning</AcademyButton>
            </div>
          )}
        </GlassCard>

        <GlassCard aria-labelledby="goals-heading" className="px-4 pb-4 pt-4 tab:col-span-12 tab:px-6 desk:col-span-5">
          <TabHeader icon="target" id="goals-heading">My Goals</TabHeader>
          {goals.length > 0 ? (
            <ul className="mt-1">
              {goals.map((g) => (
                <CheckRow key={g.id} done={g.achieved}>{g.title}</CheckRow>
              ))}
            </ul>
          ) : (
            <p className="py-3 text-lg text-gua-academy-soft">Your grown-up will help you choose your first goals. You can still explore everything!</p>
          )}
          <p className="mt-2 text-right">
            <Link href="/student/goals" className="inline-flex min-h-11 items-center rounded-full px-3 font-extrabold text-gua-link underline-offset-4 hover:underline">
              See all my goals
            </Link>
          </p>
        </GlassCard>
      </div>

      {data.worldHref && (
        <GlassCard aria-labelledby="world-heading" className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4 tab:flex-nowrap tab:px-7">
          <Icon name="mountain" size={72} />
          <div className="flex-1">
            <h2 id="world-heading" className="text-[1.5rem] tab:text-[1.95rem]">Academy World</h2>
            <p className="text-lg font-bold text-gua-academy-soft">Walk around the 3D campus and practice with Ms. Grace.</p>
          </div>
          <AcademyButton href={data.worldHref} tone="blue" icon="play" className="min-h-[60px] w-full tab:w-auto">
            Explore in 3D
          </AcademyButton>
        </GlassCard>
      )}

      {data.tools && data.tools.length > 0 && (
        <ul className="flex flex-wrap gap-3" aria-label="My tools">
          {data.tools.map((t) => (
            <li key={t.href}>
              <Link href={t.href} className="gua-btn gua-btn-white gua-btn-sm gap-2">
                <Icon name={t.icon} size={32} />
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <nav aria-label="My places" className="grid grid-cols-2 gap-4 tab:grid-cols-4 tab:gap-5">
        <ShortcutTile href="/student/learning" icon="books" label="My Courses" tone="blue" />
        <ShortcutTile href={data.storybooksHref} icon="storybook" label="My Storybooks" tone="yellow" />
        <ShortcutTile href="/student/games" icon="controller" label="My Games" tone="blue" />
        <ShortcutTile href="/student/trophies" icon="trophy" label="My Achievements" tone="yellow" />
      </nav>

      <GlassCard aria-labelledby="journey-heading" className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[2rem] px-5 py-4 tab:flex-nowrap tab:px-7">
        <Icon name="mountain" size={72} />
        <h2 id="journey-heading" className="text-[1.5rem] tab:text-[1.95rem]">
          <Link href="/student/goals" className="hover:underline">My Growth Journey</Link>
        </h2>
        <div className="order-last w-full tab:order-none tab:flex-1">
          <ProgressBar value={bar.done} max={bar.total} label={`${bar.label}: progress`} />
        </div>
        <div className="ml-auto text-right tab:ml-0">
          <p className="font-[family-name:var(--font-gua-display)] text-[1.3rem] font-bold leading-tight tab:text-[1.6rem]">{bar.level ?? bar.label}</p>
          <p className="text-lg font-bold text-gua-academy-soft">
            {bar.level ? `${bar.label}: ` : ""}
            {bar.done} of {bar.total} steps
          </p>
        </div>
      </GlassCard>
    </div>
  );
}
