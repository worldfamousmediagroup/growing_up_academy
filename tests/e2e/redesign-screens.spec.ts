import { expect, test } from "@playwright/test";
import { familyWithChild, finishCharmSchool, serviceClient } from "./helpers";

const nick = (prefix: string) => `${prefix}${Date.now().toString().slice(-5)}`.replace(/\d/g, (d) => "abcdefghij"[Number(d)]);

/**
 * Redesign review: every main student page renders inside the new design
 * system, and a screenshot of each is saved for Jay's side-by-side review
 * (CI uploads test-results/screens as an artifact).
 */
test("student pages render in the new design", async ({ page }) => {
  test.setTimeout(120_000);
  const nickname = nick("Jordan");
  await familyWithChild(page, nickname);
  await finishCharmSchool(nickname);
  const db = serviceClient();
  const { data: lesson } = await db.from("lessons").select("id").eq("slug", "the-magic-words").single();

  await page.goto("/parent");
  await page.getByRole("button", { name: `Open the academy for ${nickname}` }).click();
  await expect(page).toHaveURL(/\/student$/);

  const pages: [string, string, string][] = [
    ["home", "/student", `Welcome, ${nickname}!`],
    ["learning", "/student/learning", "My Learning"],
    ["charm-school", "/student/place/charm-school", "Charm School"],
    ["lesson", `/student/lesson/${lesson!.id}`, "The Magic Words"],
    ["library", "/student/place/storybook-library", "Storybook Library"],
    ["challenges", "/student/achievements", "My challenges"],
    ["trophies", "/student/trophies", "My trophy room"],
    ["goals", "/student/goals", "My Goals"],
    ["family", "/student/family", "My Family"],
    ["games", "/student/games", "My Games"],
    ["calm", "/student/calm?from=%2Fstudent", "Calm Corner"],
    ["settings", "/student/settings", "Settings"],
  ];
  for (const [name, url, heading] of pages) {
    await page.goto(url);
    await expect(page.getByRole("heading", { level: 1, name: heading }).first()).toBeVisible();
    await page.screenshot({ path: `test-results/screens/${name}.png`, fullPage: true });
  }
});

test("public pages render in the new design", async ({ page }) => {
  const pages: [string, string, string][] = [
    ["site-home", "/", "Life Skills for Real-Life Success!"],
    ["site-sign-in", "/sign-in", "Welcome back"],
    ["site-get-started", "/get-started", "Get Started Free"],
    ["site-programs", "/programs", ""],
    ["site-pricing", "/pricing", ""],
    ["site-parents", "/parents", ""],
  ];
  for (const [name, url, heading] of pages) {
    await page.goto(url);
    const h1 = page.getByRole("heading", { level: 1 }).first();
    await expect(heading ? page.getByRole("heading", { level: 1, name: heading }) : h1).toBeVisible();
    await expect(page.getByRole("banner").getByRole("link", { name: "Get Started", exact: true }).first()).toBeVisible();
    await page.screenshot({ path: `test-results/screens/${name}.png`, fullPage: true });
  }
});
