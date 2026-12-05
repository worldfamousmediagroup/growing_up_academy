import { describe, expect, it } from "vitest";
import { CREW, EA_CREW } from "@/components/crew";
import { EA_CREW_SHEETS } from "@/lib/every-ability-crew";

describe("draft Every Ability Crew", () => {
  it("has six characters, each with a sheet and a different assistive device", () => {
    const slugs = Object.keys(EA_CREW);
    expect(slugs).toHaveLength(6);
    expect(Object.keys(EA_CREW_SHEETS).sort()).toEqual([...slugs].sort());
    const devices = Object.values(EA_CREW).map((l) => l.device);
    expect(new Set(devices).size).toBe(6);
  });

  it("stays out of the public Charm Crew until approved", () => {
    for (const slug of Object.keys(EA_CREW)) expect(Object.keys(CREW)).not.toContain(slug);
  });

  it("never names a diagnosis or calls a disability a superpower", () => {
    const text = JSON.stringify(EA_CREW_SHEETS).toLowerCase();
    expect(text).not.toMatch(/superpower|diagnos|autis|cerebral|deaf|blind|suffer|confined|wheelchair-bound/);
  });
});
