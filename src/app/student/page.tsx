import Link from "next/link";
import { Icon } from "@/components/gua/icons";
import { CheckRow, GlassCard, TabHeader } from "@/components/gua/ui";
import { StudentDashboardView } from "@/components/gua/student-dashboard";
import { requireChild } from "@/lib/auth";
import { dashboardGoals } from "@/lib/dashboard";
import { getAdventure, getChildLearning, getDashboard, getWorldState } from "@/lib/student";

export const metadata = { title: "Home" };

/**
 * The student home: the approved simplified dashboard, filled from the child's
 * own plan and progress. The full campus lives on My Learning.
 */
export default async function StudentHomePage() {
  const { token, child } = await requireChild();
  const [{ profile, goals, achievedGoals }, adventure, world] = await Promise.all([getChildLearning(token), getAdventure(token), getWorldState(token)]);
  const dash = await getDashboard(token, child.premium, adventure);
  const show = (section: string) => !profile.hidden_sections.includes(section as never);
  const welcomeWaiting = !!adventure && !adventure.welcome_done;
  // Academy World shows only when the owner turned it on and the grown-up allows 3D.
  const worldHref = world.open && world.three_d ? "/student/world" : undefined;

  // The extra-simple home screen a grown-up can choose: three very large buttons only.
  if (profile.simplified_dashboard) {
    const big = "gua-tile min-h-44 gap-3 p-6 text-center font-[family-name:var(--font-gua-display)] text-[1.8rem] font-bold";
    return (
      <div className="space-y-6">
        <h1 className="text-[2.6rem]">Hello, {child.nickname}!</h1>
        {welcomeWaiting && (
          <Link href="/student/welcome" className="gua-card flex min-h-20 items-center gap-4 bg-gua-pale-yellow px-5 py-3 text-xl font-extrabold">
            <Icon name="storybook" size={52} />
            Your adventure is ready! Tap to start your welcome.
          </Link>
        )}
        <ul className="grid gap-5 tab:grid-cols-3" aria-label="What would you like to do?">
          <li>
            <Link href={dash.lesson ? `/student/lesson/${dash.lesson.id}` : "/student/learning"} className={`${big} gua-tile-yellow`}>
              <Icon name="learning" size={88} />Keep learning
            </Link>
          </li>
          {show("routines") && (
            <li>
              <Link href="/student/routines" className={`${big} gua-tile-yellow`}>
                <Icon name="check" size={88} />My routines
              </Link>
            </li>
          )}
          {show("stories") && (
            <li>
              <Link href="/student/stories" className={`${big} gua-tile-blue`}>
                <Icon name="storybook" size={88} />My stories
              </Link>
            </li>
          )}
          {show("talk") && (
            <li>
              <Link href="/student/talk" className={`${big} gua-tile-yellow`}>
                <Icon name="wave" size={88} />My Talk Board
              </Link>
            </li>
          )}
          {show("challenges") && (
            <li>
              <Link href="/student/achievements" className={`${big} gua-tile-blue`}>
                <Icon name="target" size={88} />My challenges
              </Link>
            </li>
          )}
          {worldHref && (
            <li>
              <Link href={worldHref} className={`${big} gua-tile-blue`}>
                <Icon name="mountain" size={88} />Academy World
              </Link>
            </li>
          )}
          {show("calm") && (
            <li>
              <Link href="/student/calm?from=%2Fstudent" className={`${big} bg-gua-lavender-soft`}>
                <Icon name="lotus" size={88} />Calm Corner
              </Link>
            </li>
          )}
        </ul>
        {show("goals") && goals.length > 0 && (
          <GlassCard aria-labelledby="goals-heading" className="px-5 pb-4 pt-4">
            <TabHeader icon="target" id="goals-heading">My Goals</TabHeader>
            <ul>{dashboardGoals(goals, achievedGoals).map((g) => <CheckRow key={g.id} done={g.achieved}>{g.title}</CheckRow>)}</ul>
          </GlassCard>
        )}
      </div>
    );
  }

  return (
    <StudentDashboardView
      data={{
        nickname: child.nickname,
        lesson: dash.lesson,
        started: dash.started,
        goals: show("goals") ? dashboardGoals(goals, achievedGoals) : [],
        bar: dash.bar,
        welcomeWaiting,
        storybooksHref: "/student/place/storybook-library",
        worldHref,
        tools: [
          ...(show("routines") ? [{ href: "/student/routines", label: "My routines", icon: "check" as const }] : []),
          ...(show("stories") ? [{ href: "/student/stories", label: "My social stories", icon: "storybook" as const }] : []),
          ...(show("talk") ? [{ href: "/student/talk", label: "My Talk Board", icon: "wave" as const }] : []),
        ],
      }}
    />
  );
}
