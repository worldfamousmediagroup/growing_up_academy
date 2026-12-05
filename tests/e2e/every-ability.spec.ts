import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { familyWithChild, serviceClient } from "./helpers";

const nick = (prefix: string) => `${prefix}${Date.now().toString().slice(-5)}`.replace(/\d/g, (d) => "abcdefghij"[Number(d)]);

/** WCAG 2.2 A and AA rules that axe can check automatically. Manual testing is still required. */
async function expectNoSeriousViolations(page: Page, where: string) {
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const serious = result.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${where}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target}`)).toEqual([]);
}

test("a parent sets up learning settings and the child's whole area adapts", async ({ page }) => {
  const nickname = nick("Ade");
  await familyWithChild(page, nickname);
  const db = serviceClient();
  const { data: child } = await db.from("child_profiles").select("id").eq("nickname", nickname).single();

  // A Charm School lesson with a published simplified version.
  const { data: lesson } = await db.from("lessons").select("id, title, course:courses!inner(program:programs!inner(slug))").eq("status", "published").eq("course.program.slug", "charm-school").limit(1).single();
  await db.from("lesson_variants").upsert({ lesson_id: lesson!.id, level: "simplified", status: "published", body: [{ type: "paragraph", text: "Simple step one." }, { type: "paragraph", text: "Simple step two." }] });

  await page.goto(`/parent/children/${child!.id}`);
  await page.getByRole("link", { name: "Learning settings" }).click();
  await expect(page.getByRole("heading", { name: `How ${nickname} learns best` })).toBeVisible();
  await expect(page.getByText(/We never ask for a diagnosis/)).toBeVisible();
  await expectNoSeriousViolations(page, "parent learning settings");

  await page.getByRole("button", { name: /Big and clear/ }).click();
  await expect(page.getByText("Starting point applied.")).toBeVisible();
  await page.getByRole("button", { name: /One step at a time/ }).click();
  await expect(page.getByText(/Current starting point:/)).toContainText("One step at a time");

  await page.getByLabel("Charm School").selectOption("guided");
  await page.getByRole("button", { name: "Save support levels" }).click();
  await expect(page.getByText("Support levels saved.")).toBeVisible();
  await page.getByLabel("New goal").fill("Ask for a break when I need one");
  await page.getByRole("button", { name: "Add goal" }).click();
  await expect(page.getByText("Ask for a break when I need one")).toBeVisible();

  await page.goto("/parent");
  await page.getByRole("button", { name: `Open the academy for ${nickname}` }).click();
  await expect(page).toHaveURL(/\/student$/);
  const root = page.locator("[data-student-root]");
  await expect(root).toHaveAttribute("data-text-size", "larger");
  await expect(root).toHaveAttribute("data-contrast", "high");
  // The simple home screen and the child's goal.
  await expect(page.getByRole("heading", { name: `Hello, ${nickname}!` })).toBeVisible();
  await expect(page.getByRole("link", { name: "Keep learning" })).toBeVisible();
  await expect(page.getByText("Ask for a break when I need one")).toBeVisible();
  await expectNoSeriousViolations(page, "simple home screen");

  // Comfort controls are always there.
  const sound = page.getByRole("button", { name: "Sound off" });
  await sound.click();
  await expect(page.getByRole("button", { name: "Sound is off" })).toHaveAttribute("aria-pressed", "true");
  await expect(root).toHaveAttribute("data-sound", "off");
  await page.getByRole("link", { name: "The Calm Corner" }).first().click();
  await expect(page.getByRole("heading", { name: "Calm Corner" })).toBeVisible();
  await page.getByRole("button", { name: /Too much/ }).click();
  await expect(page.getByText("a quiet break is a great idea")).toBeVisible();
  await expectNoSeriousViolations(page, "Calm Corner");
  await page.getByRole("link", { name: "I'm ready to go back" }).click();
  await expect(page).toHaveURL(/\/student$/);

  // The lesson shows the simplified version, one step at a time.
  await page.goto(`/student/lesson/${lesson!.id}`);
  await expect(page.getByText("Step 1 of 2")).toBeVisible();
  await expect(page.getByText("Simple step one.")).toBeVisible();
  await page.getByRole("button", { name: "Next step →" }).click();
  await expect(page.getByText("Simple step two.")).toBeVisible();
  await expect(page.getByText("That was the last step.")).toBeVisible();
  await expectNoSeriousViolations(page, "adapted lesson");

  await db.from("lesson_variants").delete().eq("lesson_id", lesson!.id);
});

test("a child with no settings sees the usual dashboard, plus the comfort controls", async ({ page }) => {
  const nickname = nick("Bo");
  await familyWithChild(page, nickname);
  await page.getByRole("button", { name: `Open the academy for ${nickname}` }).click();
  await expect(page).toHaveURL(/\/student$/);
  const root = page.locator("[data-student-root]");
  await expect(root).not.toHaveAttribute("data-text-size", /.+/);
  await expect(page.getByRole("heading", { name: "Continue Learning" })).toBeVisible();
  await page.getByRole("button", { name: "Stop moving" }).click();
  await expect(root).toHaveAttribute("data-motion", "reduced");
  await expect(page.getByRole("link", { name: "The Calm Corner" }).first()).toBeVisible();
  await expectNoSeriousViolations(page, "dashboard");
  await page.goto("/student/learning");
  await expect(page.getByRole("heading", { name: "Places on campus" })).toBeVisible();
  await expectNoSeriousViolations(page, "My Learning");
});
