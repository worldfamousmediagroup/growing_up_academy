import { describe, expect, it } from "vitest";
import { adventureList, challenges, firstPicks, milestoneGrowth, readAdventure, todaysAdventure, visibleItems, type AdventureItem } from "@/lib/journey/adventure";

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const item = (n: number, kind: AdventureItem["kind"], state: AdventureItem["state"] = "planned", extra: Partial<AdventureItem> = {}): AdventureItem => ({
  id: id(n),
  kind,
  title: `${kind} ${n}`,
  horizon: 7,
  sort_order: n,
  is_premium: false,
  href: kind === "achievement" ? `/student/achievements#challenge-${id(n)}` : kind === "storybook" ? `/student/book/book-${n}` : `/student/lesson/${id(n)}`,
  state,
  ...extra,
});

const raw = (items: AdventureItem[], extra = {}) => ({ has_plan: true, welcome_done: false, favorites: [], interests: [], items, programs: [], milestones: [{ title: "Practices sharing", horizon: 30 }], resume: null, ...extra });

describe("readAdventure", () => {
  it("returns nothing without an approved plan", () => {
    expect(readAdventure(null)).toBeNull();
    expect(readAdventure({ has_plan: false })).toBeNull();
  });

  it("drops links that leave the student area", () => {
    const data = readAdventure(raw([item(1, "lesson"), { ...item(2, "lesson"), href: "https://example.com" }], { resume: { title: "x", href: "javascript:alert(1)" } }));
    expect(data?.items.map((i) => i.sort_order)).toEqual([1]);
    expect(data?.resume).toBeNull();
  });
});

describe("the My Adventure panel", () => {
  const items = [item(0, "welcome"), item(1, "lesson", "done"), item(2, "storybook"), item(3, "achievement", "waiting"), item(4, "lesson", "planned", { is_premium: true }), item(5, "achievement", "done")];

  it("hides premium items from a free family, with no upgrade prompt", () => {
    expect(visibleItems(readAdventure(raw(items))!, false).some((i) => i.is_premium)).toBe(false);
    expect(visibleItems(readAdventure(raw(items))!, true)).toHaveLength(6);
  });

  it("today's adventure is the first unfinished lesson or book", () => {
    expect(todaysAdventure(items)?.sort_order).toBe(2);
    expect(todaysAdventure([item(1, "lesson", "done")])).toBeNull();
  });

  it("offers up to three first picks", () => {
    expect(firstPicks([...items, item(6, "lesson"), item(7, "lesson")]).map((i) => i.sort_order)).toEqual([2, 4, 6]);
  });

  it("lists unfinished challenges first", () => {
    expect(challenges(items).map((i) => i.sort_order)).toEqual([3, 5]);
    expect(adventureList(items).every((i) => i.kind === "lesson" || i.kind === "storybook")).toBe(true);
  });

  it("the milestone plant grows with finished steps and never shrinks below a sprout", () => {
    const data = readAdventure(raw(items))!;
    const growth = milestoneGrowth(data, items);
    expect(growth.milestone?.title).toBe("Practices sharing");
    expect(growth.total).toBe(5);
    expect(growth.done).toBe(2);
    expect(growth.stage).toBeGreaterThan(0);
    const all = items.map((i) => ({ ...i, state: "done" as const }));
    expect(milestoneGrowth(data, all).stage).toBe(4);
    expect(milestoneGrowth(data, []).stage).toBe(0);
  });
});
