import { describe, expect, it } from "vitest";
import { GAME_INFO, GAME_SLUGS, isGameSlug, pick, type Question } from "@/lib/games/core";
import { FEELING_STORIES, FEELINGS_PER_PLAY, feelingStories } from "@/lib/games/emotion-explorer";
import { FRIEND_STORIES, PLANKS } from "@/lib/games/friendship-builder";
import { MISSIONS, TEAM } from "@/lib/games/leadership-quest";
import { MANNERS_ROUNDS, mannersRounds, ROUNDS_PER_PLAY } from "@/lib/games/manners-match";
import { DAY, daySurprises, JOBS_PER_PART } from "@/lib/games/responsibility-challenge";
import { PLACES, townQuestions } from "@/lib/games/safety-explorer";

const unique = (xs: string[]) => expect(new Set(xs).size).toBe(xs.length);

function fairQuestion(q: Question) {
  expect(q.choices, q.id).toHaveLength(3);
  expect(q.choices.filter((c) => c.good), q.id).toHaveLength(1);
  unique(q.choices.map((c) => c.label));
  for (const c of q.choices) expect(c.why.length, `${q.id}: ${c.label}`).toBeGreaterThan(10);
}

describe("My Games", () => {
  it("knows its six games and nothing else", () => {
    expect(GAME_SLUGS).toHaveLength(6);
    for (const slug of GAME_SLUGS) expect(GAME_INFO[slug].slug).toBe(slug);
    expect(isGameSlug("manners-match")).toBe(true);
    expect(isGameSlug("constructor")).toBe(false);
  });

  it("picks the same items for the same play, and different ones across plays", () => {
    const items = ["a", "b", "c", "d", "e", "f"];
    expect(pick(items, 3, "x")).toEqual(pick(items, 3, "x"));
    unique(pick(items, 3, "x"));
    expect(new Set(Array.from({ length: 30 }, (_, i) => pick(items, 1, `${i}`)[0])).size).toBeGreaterThan(3);
  });

  it("Manners Match: every moment has its own answer", () => {
    for (const r of MANNERS_ROUNDS) {
      expect(r.pairs).toHaveLength(4);
      unique(r.pairs.map((p) => p.moment));
      unique(r.pairs.map((p) => p.manners));
    }
    expect(mannersRounds("s")).toHaveLength(ROUNDS_PER_PLAY);
  });

  it("Responsibility Challenge: every plan can be finished", () => {
    for (const part of DAY) {
      expect(part.jobs.filter((j) => j.good).length).toBeGreaterThanOrEqual(JOBS_PER_PART);
      expect(part.jobs.some((j) => !j.good)).toBe(true);
      part.surprises.forEach(fairQuestion);
    }
    expect(daySurprises("s")).toHaveLength(DAY.length);
  });

  it("Friendship Builder: a plank for every turn, and always a kind and an unkind reply", () => {
    for (const s of FRIEND_STORIES) {
      expect(s.turns).toHaveLength(PLANKS);
      for (const t of s.turns) {
        expect(t.replies.some((r) => r.good)).toBe(true);
        expect(t.replies.some((r) => !r.good)).toBe(true);
        unique(t.replies.map((r) => r.label));
      }
    }
  });

  it("Safety Explorer: one safe choice each, and wrong answers never claim to be safe", () => {
    unique(PLACES.map((p) => p.id));
    PLACES.flatMap((p) => p.questions).forEach((q) => {
      fairQuestion(q);
      for (const c of q.choices) expect(c.why.includes("Look again!"), c.label).toBe(!c.good);
    });
    expect(Object.keys(townQuestions("s"))).toEqual(PLACES.map((p) => p.id));
  });

  it("Emotion Explorer: one right name, and more than one helpful idea", () => {
    for (const s of FEELING_STORIES) {
      unique([s.feeling.name, ...s.others.map((o) => o.name)]);
      expect(s.ideas.filter((i) => i.good).length).toBeGreaterThanOrEqual(2);
      // The story must not give the answer away.
      expect(`${s.story} ${s.clue}`.toLowerCase()).not.toContain(s.feeling.name.toLowerCase());
    }
    expect(feelingStories("s")).toHaveLength(FEELINGS_PER_PLAY);
  });

  it("Leadership Quest: each teammate has exactly one best job in every mission", () => {
    for (const m of MISSIONS) {
      expect(m.jobs.map((j) => j.best).sort()).toEqual(TEAM.map((t) => t.slug).sort());
      m.choices.forEach(fairQuestion);
    }
  });
});
