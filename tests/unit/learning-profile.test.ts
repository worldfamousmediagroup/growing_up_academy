import { describe, expect, it } from "vitest";
import {
  applyPreset, chooseLessonBody, DEFAULT_PROFILE, learningProfile, PRESET_INFO, PRESETS, profileAttributes, profileFromForm, readProfile, stepByStep,
} from "@/lib/learning-profile";

const form = (entries: [string, string][]) => {
  const f = new FormData();
  for (const [k, v] of entries) f.append(k, v);
  return f;
};

describe("learning profile", () => {
  it("defaults keep today's look: no page attributes at all", () => {
    expect(profileAttributes(DEFAULT_PROFILE)).toEqual({});
    expect(learningProfile.parse(DEFAULT_PROFILE)).toEqual(DEFAULT_PROFILE);
  });

  it("reads a stored row and ignores broken or unknown values", () => {
    const p = readProfile({ text_size: "larger", narration_rate: "0.85", spacing: "huge", diagnosis: "anything", communication: ["picture", "telepathy"] });
    expect(p.text_size).toBe("larger");
    expect(p.narration_rate).toBe(0.85);
    expect(p.spacing).toBe("standard");
    expect(p.communication).toEqual([]);
    expect(p).not.toHaveProperty("diagnosis");
    expect(readProfile(null)).toEqual(DEFAULT_PROFILE);
  });

  it("every preset is a valid profile and is named by what it does", () => {
    for (const key of PRESETS) {
      const p = applyPreset(DEFAULT_PROFILE, key);
      expect(learningProfile.safeParse(p).success).toBe(true);
      expect(p.preset).toBe(key);
      expect(PRESET_INFO[key].name).not.toMatch(/autis|adhd|dyslex|disab|syndrome/i);
    }
  });

  it("turns settings into page attributes", () => {
    const p = applyPreset(applyPreset(DEFAULT_PROFILE, "calm_quiet"), "big_clear");
    expect(profileAttributes(p)).toMatchObject({
      "data-text-size": "larger", "data-spacing": "wide", "data-contrast": "high", "data-motion": "reduced",
      "data-backgrounds": "simple", "data-targets": "large", "data-celebrations": "off",
    });
    expect(profileAttributes({ ...DEFAULT_PROFILE, dyslexia_font: true, mute_all: true })).toEqual({ "data-font": "readable", "data-sound": "off" });
  });

  it("reads the parent form safely, clamping anything out of range", () => {
    const p = profileFromForm(form([
      ["instruction_level", "simplified"], ["text_size", "enormous"], ["one_step_at_a_time", "on"], ["narration_rate", "9"],
      ["sound_effects", "250"], ["music", ""], ["break_reminder_minutes", "2"], ["hidden_sections", "trophies"], ["hidden_sections", "admin"],
      ["communication", "symbol"], ["communication", "symbol"], ["preset", "nonsense"],
    ]));
    expect(p.instruction_level).toBe("simplified");
    expect(p.text_size).toBe("standard");
    expect(p.one_step_at_a_time).toBe(true);
    expect(p.read_aloud).toBe(false); // unticked boxes are off
    expect(p.narration_rate).toBe(1.5);
    expect(p.sound_effects).toBe(100);
    expect(p.music).toBe(0);
    expect(p.break_reminder_minutes).toBe(5);
    expect(p.hidden_sections).toEqual(["trophies"]);
    expect(p.communication).toEqual(["symbol"]);
    expect(p.preset).toBeNull();
  });

  it("shows the asked-for lesson version, or falls back to the standard one", () => {
    const variants = [{ level: "simplified", body: "short" }];
    expect(chooseLessonBody("standard", variants, "simplified")).toEqual({ body: "short", level: "simplified" });
    expect(chooseLessonBody("standard", variants, "detailed")).toEqual({ body: "standard", level: "standard" });
    expect(chooseLessonBody("standard", variants, "standard")).toEqual({ body: "standard", level: "standard" });
  });

  it("guided learning means one step at a time, per program", () => {
    expect(stepByStep(DEFAULT_PROFILE, "guided")).toBe(true);
    expect(stepByStep(DEFAULT_PROFILE, "independent")).toBe(false);
    expect(stepByStep({ ...DEFAULT_PROFILE, one_step_at_a_time: true }, undefined)).toBe(true);
  });
});
