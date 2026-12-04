import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Lesson slugs are looked up across programs, so each must be unique in the whole academy.
describe("program content", () => {
  it("never reuses a lesson slug in two programs", () => {
    const dir = join(__dirname, "../../supabase/content");
    const seen = new Map<string, string>();
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
      const data = JSON.parse(readFileSync(join(dir, file), "utf8")) as { courses?: { lessons: { slug: string }[] }[] };
      for (const course of data.courses ?? [])
        for (const { slug } of course.lessons) {
          expect(seen.get(slug), `${slug} in ${file}`).toBeUndefined();
          seen.set(slug, file);
        }
    }
    expect(seen.size).toBeGreaterThan(100);
  });
});
