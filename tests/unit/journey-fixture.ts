import fs from "node:fs";
import path from "node:path";
import { bank } from "@/lib/journey/bank";
import type { Child, Item, Program } from "@/lib/journey/engine";

/** Builds the engine's catalog input from the repo's content files, as the seed does. */
const DIVISIONS: Record<string, string[]> = {
  "charm-school": ["junior", "intermediate"],
  "money-masters": ["junior", "intermediate"],
  "confidence-academy": ["junior", "intermediate"],
  "emotional-intelligence": ["junior", "intermediate"],
  "digital-citizenship": ["intermediate"],
  "everyday-independence": ["junior", "intermediate"],
  "leadership-academy": ["intermediate"],
  "young-entrepreneurs": ["intermediate"],
  "healthy-habits": ["junior", "intermediate"],
  "friendships-and-relationships": ["junior", "intermediate"],
  "safety-and-awareness": ["junior", "intermediate"],
  "resilience-and-mindset": ["junior", "intermediate"],
  "community-and-compassion": ["junior", "intermediate"],
  "preparing-for-life": ["senior"],
};
const NAMES: Record<string, string> = { "charm-school": "Charm School" };
/** Every Ability courses: all divisions, suggested apart from the plan. */
const EVERY_ABILITY = new Set(["my-everyday-life", "social-stars", "understanding-my-feelings", "focus-and-flourish", "confidence-without-limits", "my-money-journey", "communication-champions", "safe-and-strong", "my-sensory-toolkit", "my-path-to-independence"]);

export function catalog(): { programs: Program[]; items: Item[] } {
  const programs: Program[] = Object.entries(bank.catalog.programs).map(([slug, p]) => ({
    slug,
    name: NAMES[slug] ?? slug.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" "),
    divisions: DIVISIONS[slug] ?? ["junior", "intermediate", "senior"],
    release_state: slug === "preparing-for-life" ? "hidden" : "available",
    published: true,
    premium: slug !== "charm-school",
    collection: EVERY_ABILITY.has(slug) ? "every_ability" : "core",
    themes: p.themes,
    objectives: p.objectives,
  }));
  const items: Item[] = [];
  let sort = 0;
  for (const [slug, p] of Object.entries(bank.catalog.programs)) {
    const file = path.join(__dirname, "../../supabase/content", `${slug}.json`);
    if (!fs.existsSync(file)) continue;
    const content = JSON.parse(fs.readFileSync(file, "utf8")) as { courses: { slug: string; lessons: { slug: string; title: string; minutes: number }[] }[] };
    for (const c of content.courses)
      for (const l of c.lessons)
        items.push({ kind: "lesson", key: `${slug}/${l.slug}`, title: l.title, program: slug, objectives: p.courses[c.slug] ?? [], divisions: DIVISIONS[slug] ?? ["junior", "intermediate", "senior"], published: true, premium: slug !== "charm-school", minutes: l.minutes, sort: sort++ });
  }
  for (const [slug, objectives] of Object.entries(bank.catalog.storybooks))
    items.push({ kind: "storybook", key: `book/${slug}`, title: slug, program: "charm-school", objectives, divisions: DIVISIONS["charm-school"], published: true, premium: false, sort: sort++ });
  items.push({ kind: "game", key: "game/table-setting", title: "Table setting game", program: "charm-school", objectives: ["table-manners"], divisions: [], published: true, premium: false, timed: true, sort: sort++ });
  items.push({ kind: "game", key: "game/money-lab", title: "Money Lab", program: "money-masters", objectives: ["saving", "spending-wisely"], divisions: [], published: true, premium: true, sort: sort++ });
  for (const [badge, objectives] of Object.entries(bank.catalog.badges)) {
    const program = bank.catalog.programs[badge] ? badge : "charm-school";
    for (let n = 1; n <= 3; n++)
      items.push({ kind: "achievement", key: `ach/${badge}/${n}`, title: `${badge} ${n}`, program, objectives, divisions: [], published: true, premium: program !== "charm-school", sort: sort++ });
  }
  return { programs, items };
}

export function child(over: Partial<Child> = {}): Child {
  return {
    nickname: "Maya",
    age: 9,
    division: "junior",
    goals: [],
    skills: {},
    interests: [],
    comfort: [],
    days: "3",
    minutes: "10",
    completed: [],
    entitled_premium: true,
    consent_active: true,
    ...over,
  };
}
