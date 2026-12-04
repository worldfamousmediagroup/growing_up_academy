import { describe, expect, it } from "vitest";
import { approximateAge, birthYears, divisionForAge } from "@/lib/divisions";

const divisions = [
  { slug: "junior", min_age: 7, max_age: 9, is_launched: true },
  { slug: "intermediate", min_age: 10, max_age: 13, is_launched: true },
  { slug: "senior", min_age: 14, max_age: 17, is_launched: false },
];

describe("divisions", () => {
  it("computes age from birth year only", () => {
    expect(approximateAge(2018, new Date("2026-12-04"))).toBe(8);
  });
  it.each([[7, "junior"], [9, "junior"], [10, "intermediate"], [13, "intermediate"]])("age %i → %s", (age, slug) => {
    expect(divisionForAge(age, divisions)?.slug).toBe(slug);
  });
  it("places younger children in the youngest launched division", () => {
    expect(divisionForAge(5, divisions)?.slug).toBe("junior");
  });
  it("places teens in the oldest launched division until Senior opens", () => {
    expect(divisionForAge(15, divisions)?.slug).toBe("intermediate");
    expect(divisionForAge(15, divisions.map((d) => ({ ...d, is_launched: true })))?.slug).toBe("senior");
  });
  it("returns nothing when no division is launched", () => {
    expect(divisionForAge(8, divisions.map((d) => ({ ...d, is_launched: false })))).toBeUndefined();
  });
  it("offers birth years for ages 6 to 18", () => {
    const years = birthYears(new Date("2026-12-04"));
    expect(years[0]).toBe(2020);
    expect(years.at(-1)).toBe(2008);
  });
});
