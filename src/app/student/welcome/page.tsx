import { redirect } from "next/navigation";
import { StudentWelcome } from "@/components/journey/student-welcome";
import { requireChild } from "@/lib/auth";
import { firstPicks, visibleItems } from "@/lib/journey/adventure";
import { getAdventure } from "@/lib/student";

export const metadata = { title: "Welcome" };

/** The child's first-visit welcome, available once a grown-up has approved the learning plan. */
export default async function WelcomePage() {
  const { token, child } = await requireChild();
  const adventure = await getAdventure(token);
  if (!adventure) redirect("/student");
  const picks = firstPicks(visibleItems(adventure, child.premium)).map(({ id, title, href, kind }) => ({ id, title, href, kind }));
  return <StudentWelcome nickname={child.nickname} interests={adventure.interests} favorites={adventure.favorites} picks={picks} />;
}
