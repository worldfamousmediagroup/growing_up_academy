import { describe, expect, it } from "vitest";
import { CREW, EA_CREW } from "@/components/crew";
import { readFileSync } from "node:fs";
import { EA_CENTER_GUIDE, EA_CREW_SHEETS, EA_PROGRAM_HOSTS } from "@/lib/every-ability-crew";

describe("draft Every Ability Crew", () => {
  it("has six characters, each with a sheet and a different assistive device", () => {
    const slugs = Object.keys(EA_CREW);
    expect(slugs).toHaveLength(6);
    expect(Object.keys(EA_CREW_SHEETS).sort()).toEqual([...slugs].sort());
    const devices = Object.values(EA_CREW).map((l) => l.device);
    expect(new Set(devices).size).toBe(6);
  });

  it("is its own crew, separate from the original Charm Crew", () => {
    for (const slug of Object.keys(EA_CREW)) expect(Object.keys(CREW)).not.toContain(slug);
  });

  it("welcomes the child to every Every Ability program, each friend at least once", () => {
    const seed = readFileSync("scripts/build_seed.py", "utf8");
    const programs = [...seed.matchAll(/\("([a-z-]+)", "[^"]+", "[^"]+", "The Every Ability Center"/g)].map((m) => m[1]);
    expect(programs).toHaveLength(10);
    expect(Object.keys(EA_PROGRAM_HOSTS).sort()).toEqual([...programs].sort());
    const hosts = new Set([...Object.values(EA_PROGRAM_HOSTS).map(([s]) => s), EA_CENTER_GUIDE[0]]);
    expect([...hosts].sort()).toEqual(Object.keys(EA_CREW).sort());
  });

  it("is added to the character list as draft art", () => {
    const seed = readFileSync("supabase/seed.sql", "utf8");
    for (const slug of Object.keys(EA_CREW)) {
      expect(seed).toMatch(new RegExp(`insert into public\\.characters \\([^)]*\\) values \\('${slug}',[^;]*'Every Ability Crew student'`));
    }
  });

  it("never names a diagnosis or calls a disability a superpower", () => {
    const text = JSON.stringify([EA_CREW_SHEETS, EA_PROGRAM_HOSTS, EA_CENTER_GUIDE]).toLowerCase();
    expect(text).not.toMatch(/superpower|diagnos|autis|cerebral|deaf|blind|suffer|confined|wheelchair-bound/);
  });
});
