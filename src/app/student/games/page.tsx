import Link from "next/link";
import { Icon, type IconName } from "@/components/gua/icons";
import { PageTitle } from "@/components/gua/ui";
import { requireChild } from "@/lib/auth";

export const metadata = { title: "My Games" };

/**
 * My Games. Only games that really work have a Play button; the rest are
 * clearly marked "Coming soon". No prizes, timers or purchases.
 */
const GAMES: { title: string; about: string; icon: IconName; href?: string }[] = [
  { title: "Money Lab", about: "Earn, sort, save and shop with pretend money.", icon: "star", href: "/student/money-lab" },
  { title: "Which One Shows True Charm?", about: "Pick the kind choice in picture quizzes after each storybook.", icon: "storybook", href: "/student/place/storybook-library" },
  { title: "Manners Match", about: "Match each moment with good manners.", icon: "target" },
  { title: "Responsibility Challenge", about: "Plan your jobs and check them off.", icon: "check" },
  { title: "Friendship Builder", about: "Build a friendship with kind words.", icon: "family" },
  { title: "Safety Explorer", about: "Spot the safe choice around town.", icon: "home" },
  { title: "Emotion Explorer", about: "Name feelings and find calm ideas.", icon: "lotus" },
  { title: "Leadership Quest", about: "Lead a team through a mission.", icon: "mountain" },
];

export default async function MyGamesPage() {
  await requireChild();
  return (
    <div className="space-y-6">
      <PageTitle icon="controller" title="My Games">Play, practise and build real-life skills!</PageTitle>
      <ul className="grid grid-cols-1 gap-5 tab:grid-cols-2 desk:grid-cols-4">
        {GAMES.map((g) => (
          <li key={g.title}>
            {g.href ? (
              <Link href={g.href} className="gua-tile gua-tile-yellow h-full min-h-56 gap-2 p-5 text-center">
                <Icon name={g.icon} size={80} />
                <span className="font-[family-name:var(--font-gua-display)] text-[1.45rem] font-bold leading-tight">{g.title}</span>
                <span className="text-base">{g.about}</span>
                <span className="gua-btn gua-btn-sm mt-1">Play</span>
              </Link>
            ) : (
              <div className="gua-tile gua-tile-blue h-full min-h-56 gap-2 p-5 text-center opacity-90 hover:transform-none">
                <Icon name={g.icon} size={80} className="grayscale-[0.4]" />
                <span className="font-[family-name:var(--font-gua-display)] text-[1.45rem] font-bold leading-tight">{g.title}</span>
                <span className="text-base">{g.about}</span>
                <span className="mt-1 rounded-full bg-white px-4 py-1.5 text-sm font-extrabold text-gua-academy-soft">Coming soon</span>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
