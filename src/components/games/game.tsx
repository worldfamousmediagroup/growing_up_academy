"use client";

import type { ComponentType } from "react";
import { EmotionExplorer } from "@/components/games/emotion-explorer";
import { FriendshipBuilder } from "@/components/games/friendship-builder";
import { GameFrame } from "@/components/games/kit";
import { LeadershipQuest } from "@/components/games/leadership-quest";
import { MannersMatch } from "@/components/games/manners-match";
import { ResponsibilityChallenge } from "@/components/games/responsibility-challenge";
import { SafetyExplorer } from "@/components/games/safety-explorer";
import { GAME_INFO, type GameSlug } from "@/lib/games/core";

const PLAY: Record<GameSlug, ComponentType<{ seed: string; finish: () => void }>> = {
  "manners-match": MannersMatch,
  "responsibility-challenge": ResponsibilityChallenge,
  "friendship-builder": FriendshipBuilder,
  "safety-explorer": SafetyExplorer,
  "emotion-explorer": EmotionExplorer,
  "leadership-quest": LeadershipQuest,
};

export function Game({ slug, readAloud, rate }: { slug: GameSlug; readAloud: boolean; rate: number }) {
  const Play = PLAY[slug];
  return (
    <GameFrame info={GAME_INFO[slug]} readAloud={readAloud} rate={rate}>
      {(game) => <Play {...game} />}
    </GameFrame>
  );
}
