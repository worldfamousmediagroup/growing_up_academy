import type { CrewSlug } from "@/components/crew";
import { stableShuffle } from "@/lib/storybook";

/**
 * Shared pieces of the My Games mini games. Everything here is pure and holds
 * no child data: a game starts, is played and ends on the page. There are no
 * timers, scores to beat, prizes or purchases, and nobody can lose.
 *
 * All game wording is SAMPLE text until the owner approves it.
 */

/** One thing a child can choose. `why` is what the game says back, always kindly. */
export type Choice = { icon: string; label: string; good: boolean; why: string };
export type Question = { id: string; icon: string; text: string; choices: Choice[] };

export type GameSlug =
  | "manners-match"
  | "responsibility-challenge"
  | "friendship-builder"
  | "safety-explorer"
  | "emotion-explorer"
  | "leadership-quest";

export type GameInfo = {
  slug: GameSlug;
  title: string;
  about: string;
  /** The Crew member who hosts the game. */
  host: CrewSlug;
  hello: string;
  how: string[];
  /** Said on the last screen. */
  learned: string;
  tryIt: string;
};

export const GAME_INFO: Record<GameSlug, GameInfo> = {
  "manners-match": {
    slug: "manners-match",
    title: "Manners Match",
    about: "Match each moment with good manners.",
    host: "cameron",
    hello: "I'm still learning my manners too! Can you help me match them?",
    how: ["Tap a moment.", "Tap the good manners that fit it.", "Finish three rounds."],
    learned: "You know just what to say and do.",
    tryIt: "Use one of these manners at your next meal.",
  },
  "responsibility-challenge": {
    slug: "responsibility-challenge",
    title: "Responsibility Challenge",
    about: "Plan your jobs and check them off.",
    host: "sofia",
    hello: "Let's plan a pretend day, then make it happen!",
    how: ["Pick two jobs for each part of the day.", "Decide what to do when a surprise pops up.", "Check off your jobs."],
    learned: "You made a plan and stuck with it, even with surprises.",
    tryIt: "Pick one job from your plan and do it at home today.",
  },
  "friendship-builder": {
    slug: "friendship-builder",
    title: "Friendship Builder",
    about: "Build a friendship with kind words.",
    host: "maya",
    hello: "Kind words are like planks in a bridge. Let's build one to a friend!",
    how: ["Choose a friend.", "Pick kind words to say.", "Each kind choice adds a plank to the bridge."],
    learned: "Your kind words built a whole bridge.",
    tryIt: "Say one kind thing to a friend or someone in your family today.",
  },
  "safety-explorer": {
    slug: "safety-explorer",
    title: "Safety Explorer",
    about: "Spot the safe choice around town.",
    host: "ms-grace",
    hello: "Let's explore our town and practise staying safe, one place at a time.",
    how: ["Tap a place on the map.", "Spot the safe choice.", "Collect a safety stamp from all six places."],
    learned: "You spotted the safe choice all over town.",
    tryIt: "Talk with your grown-up about who your safe helpers are.",
  },
  "emotion-explorer": {
    slug: "emotion-explorer",
    title: "Emotion Explorer",
    about: "Name feelings and find calm ideas.",
    host: "elijah",
    hello: "Every feeling is okay. Let's name some feelings and grow a garden!",
    how: ["Read the clues and name the feeling.", "Pick something that could help.", "Grow a flower for every feeling."],
    learned: "You named feelings and found good things to do with them.",
    tryIt: "Finish this sentence with someone you trust: “I feel … because …”",
  },
  "leadership-quest": {
    slug: "leadership-quest",
    title: "Leadership Quest",
    about: "Lead a team through a mission.",
    host: "jordan",
    hello: "Great leaders help everyone shine. Your team is ready, captain!",
    how: ["Choose a mission.", "Give each teammate a job that fits them.", "Make good choices and climb to the flag."],
    learned: "You listened, shared the jobs and lifted up your team.",
    tryIt: "Ask someone at home, “How can I help?” and then do it.",
  },
};

export const GAME_SLUGS = Object.keys(GAME_INFO) as GameSlug[];

export function isGameSlug(slug: string): slug is GameSlug {
  return Object.hasOwn(GAME_INFO, slug);
}

/** A different but repeatable pick of `count` items for each play. */
export function pick<T>(items: T[], count: number, seed: string): T[] {
  return stableShuffle(items, seed).slice(0, count);
}
