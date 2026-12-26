import Link from "next/link";
import { GAME_ICONS } from "@/components/games/icons";
import { Icon, type IconName } from "@/components/gua/icons";
import { PageTitle } from "@/components/gua/ui";
import { requireChild } from "@/lib/auth";
import { GAME_INFO, GAME_SLUGS } from "@/lib/games/core";

export const metadata = { title: "My Games" };

/** My Games. Every tile opens a game that really works. No prizes, timers or purchases. */
const GAMES: { title: string; about: string; icon: IconName; href: string }[] = [
  { title: "Money Lab", about: "Earn, sort, save and shop with pretend money.", icon: "star", href: "/student/money-lab" },
  { title: "Which One Shows True Charm?", about: "Pick the kind choice in picture quizzes after each storybook.", icon: "storybook", href: "/student/place/storybook-library" },
  ...GAME_SLUGS.map((slug) => ({ title: GAME_INFO[slug].title, about: GAME_INFO[slug].about, icon: GAME_ICONS[slug], href: `/student/games/${slug}` })),
];

export default async function MyGamesPage() {
  await requireChild();
  return (
    <div className="space-y-6">
      <PageTitle icon="controller" title="My Games">Play, practise and build real-life skills!</PageTitle>
      <ul className="grid grid-cols-1 gap-5 tab:grid-cols-2 desk:grid-cols-4">
        {GAMES.map((g) => (
          <li key={g.title}>
            <Link href={g.href} className="gua-tile gua-tile-yellow h-full min-h-56 gap-2 p-5 text-center">
              <Icon name={g.icon} size={80} />
              <span className="font-[family-name:var(--font-gua-display)] text-[1.45rem] font-bold leading-tight">{g.title}</span>
              <span className="text-base">{g.about}</span>
              <span className="gua-btn gua-btn-sm mt-1">Play</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
