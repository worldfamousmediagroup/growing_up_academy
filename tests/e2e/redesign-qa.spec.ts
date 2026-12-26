import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { familyWithChild } from "./helpers";

/**
 * Redesign phase 7: every main page, on iPad landscape and on a phone, has no
 * serious automatic WCAG 2.2 AA problems and never scrolls sideways.
 * (axe checks what it can; manual testing is still required.)
 */
const nick = (prefix: string) => `${prefix}${Date.now().toString().slice(-5)}`.replace(/\d/g, (d) => "abcdefghij"[Number(d)]);
const SIZES = [
  { name: "ipad", width: 1080, height: 810 },
  { name: "phone", width: 390, height: 844 },
];

async function check(page: Page, url: string) {
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await page.goto(url);
    await expect(page.locator("main").first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${url} scrolls sideways on ${size.name}`).toBeLessThanOrEqual(1);
    const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    const serious = result.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${url} (${size.name}): ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target}`)).toEqual([]);
  }
}

const PUBLIC = ["/", "/programs", "/programs/charm-school", "/how-it-works", "/parents", "/pricing", "/books", "/handbook", "/badges", "/charm-crew", "/charm-school-kids", "/divisions", "/free-activities", "/faq", "/about", "/schools", "/contact", "/privacy", "/childrens-privacy", "/terms", "/sign-in", "/kids", "/get-started"];

test("public pages: accessible and no sideways scrolling", async ({ page }) => {
  test.setTimeout(180_000);
  for (const url of PUBLIC) await check(page, url);
});

test("parent and student pages: accessible and no sideways scrolling", async ({ page }) => {
  test.setTimeout(240_000);
  const nickname = nick("Qa");
  await familyWithChild(page, nickname);
  for (const url of ["/parent", "/parent/achievements", "/parent/calendar", "/parent/resources", "/parent/family-access", "/parent/billing", "/parent/settings"]) await check(page, url);

  await page.setViewportSize(SIZES[0]);
  await page.goto("/parent");
  await page.getByRole("button", { name: `Open the academy for ${nickname}` }).click();
  await expect(page).toHaveURL(/\/student$/);
  for (const url of ["/student", "/student/learning", "/student/achievements", "/student/trophies", "/student/goals", "/student/family", "/student/games", "/student/games/manners-match", "/student/routines", "/student/stories", "/student/talk", "/student/settings", "/student/calm?from=%2Fstudent"]) await check(page, url);
});
