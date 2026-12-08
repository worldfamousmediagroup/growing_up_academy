import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { checkBudget, periodStarts, type BudgetSettings } from "@/lib/studio/budget";
import { EPISODE_STATUSES, dollars } from "@/lib/studio/constants";
import { buildDirectorSystem, type DirectorCharacter } from "@/lib/studio/director";
import { claudeCents, estimateVideoCents, estimateVoiceCents, isVideoEngine, VIDEO_ENGINES } from "@/lib/studio/pricing";
import { providerStatus } from "@/lib/studio/providers";
import { canSetEpisodeStatus } from "@/lib/studio/status";
import { STUDIO_NAV } from "@/components/studio/studio-nav";

const ROOT = join(__dirname, "..", "..");
const none: BudgetSettings = { daily: null, weekly: null, monthly: null, perEpisode: null, perJob: null, askAbove: null };
const zero = { today: 0, week: 0, month: 0 };

describe("Studio spending limits", () => {
  it("allows a job when no limits are set", () => {
    expect(checkBudget(5000, zero, none)).toEqual({ allowed: true, needsApproval: false });
  });
  it("stops a job that would pass the monthly limit (Jay's $150 starting cap)", () => {
    const limits = { ...none, monthly: 15000 };
    expect(checkBudget(1000, { ...zero, month: 14500 }, limits)).toMatchObject({ allowed: false });
    expect(checkBudget(500, { ...zero, month: 14500 }, limits)).toMatchObject({ allowed: true });
  });
  it("checks the day, week, per-job and per-episode limits", () => {
    expect(checkBudget(200, { ...zero, today: 2900 }, { ...none, daily: 3000 })).toMatchObject({ allowed: false, reason: expect.stringMatching(/today/) });
    expect(checkBudget(200, { ...zero, week: 9900 }, { ...none, weekly: 10000 })).toMatchObject({ allowed: false, reason: expect.stringMatching(/week/) });
    expect(checkBudget(1500, zero, { ...none, perJob: 1000 })).toMatchObject({ allowed: false, reason: expect.stringMatching(/per-job/) });
    expect(checkBudget(500, { ...zero, episode: 9800 }, { ...none, perEpisode: 10000 })).toMatchObject({ allowed: false, reason: expect.stringMatching(/episode/) });
  });
  it("asks for approval above the ask-first amount", () => {
    expect(checkBudget(600, zero, { ...none, askAbove: 500 })).toEqual({ allowed: true, needsApproval: true });
    expect(checkBudget(400, zero, { ...none, askAbove: 500 })).toEqual({ allowed: true, needsApproval: false });
  });
  it("starts weeks on Monday and months on the 1st (UTC)", () => {
    const { day, week, month } = periodStarts(new Date("2026-12-10T15:00:00Z")); // a Thursday
    expect(day.toISOString()).toBe("2026-12-10T00:00:00.000Z");
    expect(week.toISOString()).toBe("2026-12-07T00:00:00.000Z");
    expect(month.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(periodStarts(new Date("2026-12-07T01:00:00Z")).week.toISOString()).toBe("2026-12-07T00:00:00.000Z");
    expect(periodStarts(new Date("2026-12-13T23:00:00Z")).week.toISOString()).toBe("2026-12-07T00:00:00.000Z");
  });
});

describe("Studio price estimates", () => {
  it("matches the proposal's recommended episode (5 minutes, 4 takes, Kling Pro)", () => {
    expect(estimateVideoCents("kling3_pro", 300, 4)).toBe(14400);
    expect(estimateVideoCents("veo3_1", 10, 1, true)).toBe(400);
    expect(estimateVideoCents("kling3_pro", 0)).toBe(0);
  });
  it("prices voices and the AI Director", () => {
    expect(estimateVoiceCents(4500, 4)).toBe(144);
    expect(claudeCents(1_000_000, 0)).toBe(400);
    expect(claudeCents(0, 1_000_000)).toBe(2000);
    expect(claudeCents(10_000, 2_000)).toBe(8);
  });
  it("only accepts known engines", () => {
    expect(isVideoEngine("kling3_pro")).toBe(true);
    expect(isVideoEngine("toString")).toBe(false);
    expect(Object.keys(VIDEO_ENGINES).length).toBeGreaterThan(4);
  });
  it("formats dollars", () => {
    expect(dollars(1234)).toBe("$12.34");
    expect(dollars(null)).toBe("No limit");
  });
});

describe("episode statuses", () => {
  it("has the 11 production stages from the master prompt, in order", () => {
    expect(EPISODE_STATUSES.map(([, l]) => l)).toEqual([
      "Concept", "Script Development", "Storyboarding", "Voice Production", "Animation", "Editing", "Rendering",
      "Educational Review", "Final Approval", "Ready to Publish", "Published",
    ]);
  });
  it("never lets anyone publish by hand, and keeps final approval for the owner", () => {
    expect(canSetEpisodeStatus("published", "ready_to_publish", true).ok).toBe(false);
    expect(canSetEpisodeStatus("final_approval", "educational_review", false).ok).toBe(false);
    expect(canSetEpisodeStatus("ready_to_publish", "final_approval", false).ok).toBe(false);
    expect(canSetEpisodeStatus("final_approval", "educational_review", true).ok).toBe(true);
    expect(canSetEpisodeStatus("animation", "concept", false).ok).toBe(true);
    expect(canSetEpisodeStatus("final_approval", "final_approval", false).ok).toBe(true);
  });
});

describe("AI Director instructions", () => {
  const crew: DirectorCharacter[] = [
    { name: "Cameron", age: 10, role: "student", personality: ["Funny", "Sometimes impulsive"], growthArea: "Manners, patience and self-control", quote: null },
    { name: "Ms. Grace", age: null, role: "mentor", personality: ["Warm"], growthArea: "Official Academy Mentor", quote: "True charm" },
  ];
  it("carries the approved characters, the rules and the episode", () => {
    const system = buildDirectorSystem({
      characters: crew,
      series: { title: "Growing Up Academy: The Charm Crew", ageMin: 7, ageMax: 13, animationStyle: "Cinematic", guidelines: "Entertaining first", objectives: ["Sharing"] },
      episode: { title: "The Power of Sharing", synopsis: "Cameron and the ball", topic: "Sharing", objectives: ["Taking turns"], targetSeconds: 240, environment: "Playground", cast: ["Cameron"], status: "Concept", program: "Charm School" },
      lesson: { title: "Taking Turns", text: "Wait, then share." },
    });
    expect(system).toContain("Cameron, age 10");
    expect(system).toContain("Growth area: Manners, patience and self-control");
    expect(system).toContain("never write a lecture");
    expect(system).toContain("not talking to a child");
    expect(system).toContain("Never imitate or name existing studios");
    expect(system).toContain("ages 7 to 13");
    expect(system).toContain("about 4 minutes");
    expect(system).toContain("Curriculum lesson: Taking Turns");
  });
  it("only takes production material: no field for any family's data", () => {
    const src = readFileSync(join(ROOT, "src/lib/studio/director.ts"), "utf8");
    const server = readFileSync(join(ROOT, "src/lib/studio/director-server.ts"), "utf8");
    for (const table of ["child_profiles", "households", "adult_profiles", "progress", "consent_records", "household_members"]) {
      expect(src).not.toContain(table);
      expect(server).not.toContain(`from("${table}")`);
    }
  });
});

describe("Studio settings and navigation", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("reports whether a key is present without exposing it", () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-ant-test-123");
    vi.stubEnv("RUNWAYML_API_SECRET", "");
    const status = providerStatus();
    expect(status.find((p) => p.id === "anthropic")?.connected).toBe(true);
    expect(status.find((p) => p.id === "runway")?.connected).toBe(false);
    expect(JSON.stringify(status)).not.toContain("sk-ant-test-123");
  });
  it("links only to Studio sections that exist", () => {
    for (const item of STUDIO_NAV) {
      const dir = item.href.replace("/admin/studio", "src/app/admin/studio");
      expect(() => readFileSync(join(ROOT, dir, "page.tsx"))).not.toThrow();
    }
  });
  it("keeps API keys out of the database and the browser", () => {
    const migration = readFileSync(join(ROOT, "supabase/migrations/20261208000200_animation_studio_foundation.sql"), "utf8");
    expect(migration).not.toMatch(/api_key|secret/i);
    const nav = readFileSync(join(ROOT, "src/components/studio/studio-nav.tsx"), "utf8");
    expect(nav).not.toContain("process.env");
  });
});
