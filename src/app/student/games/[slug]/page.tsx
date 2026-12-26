import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Game } from "@/components/games/game";
import { GAME_ICONS } from "@/components/games/icons";
import { PageTitle } from "@/components/gua/ui";
import { SampleLabel } from "@/components/ui";
import { requireChild } from "@/lib/auth";
import { GAME_INFO, isGameSlug } from "@/lib/games/core";
import { getChildLearning } from "@/lib/student";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: isGameSlug(slug) ? GAME_INFO[slug].title : "My Games" };
}

/** One game from My Games. Free on every plan; nothing a child does here is saved. */
export default async function GamePage({ params }: Props) {
  const [{ token }, { slug }] = await Promise.all([requireChild(), params]);
  if (!isGameSlug(slug)) notFound();
  const { profile } = await getChildLearning(token);
  const info = GAME_INFO[slug];
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/student/games" className="gua-btn gua-btn-white gua-btn-sm">← Back to My Games</Link>
        <SampleLabel>Sample activity</SampleLabel>
      </div>
      <PageTitle icon={GAME_ICONS[slug]} title={info.title}>{info.about}</PageTitle>
      <Game slug={slug} readAloud={profile.read_aloud && !profile.mute_all} rate={profile.narration_rate} />
    </div>
  );
}
