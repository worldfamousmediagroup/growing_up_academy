import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { familyWithChild, serviceClient } from "./helpers";

const nick = (prefix: string) => `${prefix}${Date.now().toString().slice(-5)}`.replace(/\d/g, (d) => "abcdefghij"[Number(d)]);

async function expectNoSeriousViolations(page: Page, where: string) {
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const serious = result.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${where}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target}`)).toEqual([]);
}

test("a parent builds a routine and picks a story; the child ticks steps and reads the story", async ({ page }) => {
  const nickname = nick("Eli");
  await familyWithChild(page, nickname);
  const { data: child } = await serviceClient().from("child_profiles").select("id").eq("nickname", nickname).single();

  // Parent: routines and stories.
  await page.goto(`/parent/children/${child!.id}`);
  await page.getByRole("link", { name: "Routines and stories" }).click();
  await expect(page.getByRole("heading", { name: `${nickname}'s routines and stories` })).toBeVisible();
  await page.getByRole("button", { name: /Morning routine/ }).click();
  await expect(page.getByText("Added. Change any step, then save.")).toBeVisible();
  await page.getByRole("button", { name: "Move step 2 up" }).click();
  await expect(page.getByLabel("Words for step 1")).toHaveValue("Brush teeth");
  await page.getByLabel("Words for step 1").fill("Brush my teeth");
  await page.getByRole("button", { name: "Remove step 6" }).click();
  await expectNoSeriousViolations(page, "routine builder");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved. It shows in child mode")).toBeVisible();

  await page.getByRole("button", { name: /First, then/ }).click();
  await page.getByLabel("Words for Then").fill("Play outside");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("First–Then", { exact: true })).toBeVisible();

  await page.getByLabel("Note for My First Day at School").fill("Friday");
  await page.getByRole("listitem").filter({ hasText: "My First Day at School" }).getByRole("button", { name: "Pick" }).click();
  await expect(page.getByText("Picked: Friday")).toBeVisible();
  await expectNoSeriousViolations(page, "routines and stories");

  // Print view.
  await page.getByRole("link", { name: "Print" }).first().click();
  await expect(page.getByRole("heading", { name: "Morning routine" })).toBeVisible();
  await expect(page.getByText("Brush my teeth")).toBeVisible();

  // Child: My routines.
  await page.goto("/parent");
  await page.getByRole("button", { name: `Open the academy for ${nickname}` }).click();
  await expect(page).toHaveURL(/\/student$/);
  await page.getByRole("link", { name: "My routines" }).click();
  await expect(page.getByRole("heading", { name: "Morning routine" })).toBeVisible();
  const morning = page.getByRole("region", { name: "Morning routine" });
  await expect(morning.getByText("Ready when you are.")).toBeVisible();
  await morning.getByRole("button", { name: "Done? Brush my teeth" }).click();
  await expect(morning.getByText("1 of 5 done. Keep going at your own pace.")).toBeVisible();
  await expect(page.getByRole("region", { name: "First, then" }).getByText("Then", { exact: true })).toBeVisible();
  await expectNoSeriousViolations(page, "my routines");
  // The tick is saved.
  await page.reload();
  await expect(page.getByRole("region", { name: "Morning routine" }).getByRole("button", { name: "✓ Done Brush my teeth" })).toHaveAttribute("aria-pressed", "true");

  // Social stories: the parent's pick comes first.
  await page.goto("/student/stories");
  await expect(page.getByText("Picked for you: Friday")).toBeVisible();
  await expect(page.getByText("Ask your grown-up about this one.").first()).toBeVisible();
  await page.getByRole("link", { name: /My First Day at School/ }).click();
  await expect(page.getByText(/use my headphones/).first()).toBeVisible();
  await page.getByRole("button", { name: "I'm ready for the quiz!" }).click();
  await page.getByRole("button", { name: /Use headphones/ }).click();
  await expect(page.getByText(/Asking for what you need is a great skill/)).toBeVisible();
  await page.getByRole("button", { name: /Leave school by yourself/ }).click();
  await expect(page.getByText("That one might not help. Try another!")).toBeVisible();
  await expectNoSeriousViolations(page, "social story");
});

test("the Every Ability Center opens the first lesson of each course on the free plan", async ({ page }) => {
  const nickname = nick("Fay");
  await familyWithChild(page, nickname);
  await page.goto("/parent");
  await page.getByRole("button", { name: `Open the academy for ${nickname}` }).click();
  await expect(page).toHaveURL(/\/student$/);
  await page.goto("/student/place/every-ability-center");
  await expect(page.getByRole("heading", { name: "Every Ability Center" })).toBeVisible();
  await expect(page.getByText("Different Abilities. Endless Possibilities.")).toBeVisible();
  for (const name of [
    "My Everyday Life", "Social Stars", "Understanding My Feelings", "Focus and Flourish", "Confidence Without Limits",
    "My Money Journey", "Communication Champions", "Safe and Strong", "My Sensory Toolkit", "My Path to Independence",
  ]) {
    await expect(page.getByRole("heading", { name })).toBeVisible();
  }
  // The Every Ability Crew welcome the child: Zara at the door, a friend in each program.
  await expect(page.getByText("Everyone learns in their own way. Come in and learn yours!")).toBeVisible();
  await expect(page.getByText("Talking, signing, pointing or tapping. Every way of talking counts!")).toBeVisible();
  await expect(page.getByRole("link", { name: /Washing My Hands/ })).toBeVisible();
  await expect(page.getByText("Brushing My Teeth")).toBeVisible();
  await expect(page.getByRole("link", { name: /Brushing My Teeth/ })).toHaveCount(0);
  await expectNoSeriousViolations(page, "Every Ability Center");

  await page.getByRole("link", { name: /Washing My Hands/ }).click();
  await expect(page.getByText("Step 1. Turn on the water.")).toBeVisible();
  await expect(page.getByRole("link", { name: "← Back" })).toHaveAttribute("href", "/student/place/every-ability-center");
  await expectNoSeriousViolations(page, "Every Ability lesson");
});

test("a Phase Three course opens its free first lesson and quiz", async ({ page }) => {
  const nickname = nick("Gus");
  await familyWithChild(page, nickname);
  await page.goto("/parent");
  await page.getByRole("button", { name: `Open the academy for ${nickname}` }).click();
  await expect(page).toHaveURL(/\/student$/);
  await page.goto("/student/place/every-ability-center");
  await expect(page.getByRole("link", { name: /My Body Belongs to Me/ })).toHaveCount(0);
  await page.getByRole("link", { name: /My Trusted Grown-ups/ }).click();
  await expect(page.getByText("A parent or carer at home.").first()).toBeVisible();
  await expectNoSeriousViolations(page, "Safe and Strong lesson");
});
