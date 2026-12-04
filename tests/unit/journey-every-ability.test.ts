import { describe, expect, it } from "vitest";
import { DEFAULT_PROFILE } from "@/lib/learning-profile";
import { goalsFromOnboarding, profileFromOnboarding } from "@/lib/journey/every-ability";

const none = { comfort: [], communication: [], environment: [] };

describe("profileFromOnboarding", () => {
  it("changes nothing when no comfort answers were given", () => {
    const { profile, changed } = profileFromOnboarding(DEFAULT_PROFILE, none);
    expect(changed).toEqual([]);
    expect(profile).toEqual(DEFAULT_PROFILE);
  });

  it("turns on the matching settings", () => {
    const { profile, changed } = profileFromOnboarding(DEFAULT_PROFILE, {
      comfort: ["no-timers", "larger-text", "reduced-sounds", "step-by-step", "frequent-breaks", "extra-response-time"],
      communication: ["pictures", "aac-communication-device", "prefer-not-to-answer"],
      environment: ["simplified-visual-layouts"],
    });
    expect(profile.no_timers).toBe(true);
    expect(profile.text_size).toBe("large");
    expect(profile.quiet_mode).toBe(true);
    expect(profile.music).toBe(0);
    expect(profile.sound_effects).toBe(30);
    expect(profile.one_step_at_a_time).toBe(true);
    expect(profile.break_reminder_minutes).toBe(10);
    expect(profile.extra_time).toBe(true);
    expect(profile.simplified_layout).toBe(true);
    expect(profile.communication).toEqual(["picture", "device"]);
    expect(changed).toContain("no_timers");
  });

  it("never turns off or lowers what the parent already chose", () => {
    const parent = { ...DEFAULT_PROFILE, text_size: "largest" as const, instruction_level: "simplified" as const, break_reminder_minutes: 20, sound_effects: 10, communication: ["sign" as const] };
    const { profile } = profileFromOnboarding(parent, { comfort: ["larger-text", "frequent-breaks", "reduced-sounds"], communication: ["spoken-language"], environment: ["detailed-explanations"] });
    expect(profile.text_size).toBe("largest");
    expect(profile.instruction_level).toBe("simplified");
    expect(profile.break_reminder_minutes).toBe(20);
    expect(profile.sound_effects).toBe(10);
    expect(profile.communication).toEqual(["sign", "spoken"]);
  });

  it("quiet wins over background music", () => {
    expect(profileFromOnboarding(DEFAULT_PROFILE, { ...none, environment: ["background-music"] }).profile.music).toBe(30);
    expect(profileFromOnboarding(DEFAULT_PROFILE, { ...none, environment: ["background-music", "quiet-environments"] }).profile.music).toBe(0);
  });

  it("is stable when run twice", () => {
    const answers = { comfort: ["read-aloud", "high-contrast"], communication: ["written-language"], environment: [] };
    const once = profileFromOnboarding(DEFAULT_PROFILE, answers).profile;
    expect(profileFromOnboarding(once, answers).changed).toEqual([]);
  });
});

describe("goalsFromOnboarding", () => {
  const options = [
    { value: "improve-manners", label: "Improve manners", child_name: "Manners Star" },
    { value: "make-friends", label: "Make friends", child_name: "Friendship Builder" },
    { value: "save-money", label: "Save money" },
  ];

  it("adds chosen goals in order using the child-friendly name", () => {
    const { add, replace } = goalsFromOnboarding(["make-friends", "improve-manners", "save-money", "unknown"], options, []);
    expect(replace).toEqual([]);
    expect(add).toEqual([
      { title: "Friendship Builder", rank: 1 },
      { title: "Manners Star", rank: 2 },
      { title: "Save money", rank: 3 },
    ]);
  });

  it("replaces earlier onboarding goals but keeps the parent's own and achieved ones", () => {
    const existing = [
      { id: "a", title: "Manners Star", source: "onboarding", status: "active" },
      { id: "b", title: "Friendship Builder", source: "onboarding", status: "achieved" },
      { id: "c", title: "Finish my morning routine", source: "parent", status: "active" },
    ];
    const { add, replace } = goalsFromOnboarding(["improve-manners", "make-friends"], options, existing);
    expect(replace).toEqual(["a"]);
    expect(add).toEqual([{ title: "Manners Star", rank: 1 }]);
  });
});
