import Link from "next/link";
import { AdventurePanel } from "@/components/journey/adventure-panel";
import { CheckRow, EmptyState, GlassCard, PageTitle, TabHeader } from "@/components/gua/ui";
import { requireChild } from "@/lib/auth";
import { visibleItems } from "@/lib/journey/adventure";
import { getAdventure, getChildLearning } from "@/lib/student";

export const metadata = { title: "My Goals" };

/**
 * My Goals: the goals a grown-up chose with the child, the ones already
 * reached, and the child's adventure plan. Only a grown-up marks a goal
 * achieved. Nothing here says a goal is late or failed.
 */
export default async function MyGoalsPage() {
  const { token, child } = await requireChild();
  const [{ profile, goals, achievedGoals }, adventure] = await Promise.all([getChildLearning(token), getAdventure(token)]);
  const show = (section: string) => !profile.hidden_sections.includes(section as never);
  const items = adventure ? visibleItems(adventure, child.premium) : [];
  return (
    <div className="space-y-6">
      <PageTitle icon="star" title="My Goals">The things you are growing in, one step at a time.</PageTitle>
      {goals.length === 0 && achievedGoals.length === 0 ? (
        <EmptyState icon="target" title="No goals yet" action={<Link href="/student/learning" className="gua-btn">Explore My Learning</Link>}>
          Your grown-up will help you choose your first goals. Until then, you can explore anything you like!
        </EmptyState>
      ) : (
        <div className="grid gap-6 desk:grid-cols-2">
          <GlassCard aria-labelledby="now-heading" className="px-5 pb-4 pt-4">
            <TabHeader icon="target" id="now-heading">Working on now</TabHeader>
            {goals.length ? (
              <ul>{goals.slice(0, 5).map((g) => <CheckRow key={g.id} done={false}>{g.title}</CheckRow>)}</ul>
            ) : (
              <p className="py-2 text-lg">You reached every goal! Your grown-up can pick new ones with you.</p>
            )}
          </GlassCard>
          <GlassCard aria-labelledby="done-heading" className="px-5 pb-4 pt-4">
            <TabHeader icon="check" id="done-heading">Goals I reached</TabHeader>
            {achievedGoals.length ? (
              <ul>{achievedGoals.map((g) => <CheckRow key={g.id} done>{g.title}</CheckRow>)}</ul>
            ) : (
              <p className="py-2 text-lg text-gua-academy-soft">When your grown-up sees you reach a goal, it gets a big green check here.</p>
            )}
          </GlassCard>
        </div>
      )}
      {adventure && <AdventurePanel data={adventure} items={items} goals={goals} show={show} />}
      <p>
        <Link href="/student/achievements" className="gua-btn gua-btn-white">See my real-world challenges</Link>
      </p>
    </div>
  );
}
