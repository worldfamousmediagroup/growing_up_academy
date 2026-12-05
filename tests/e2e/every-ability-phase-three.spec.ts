import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { familyWithChild, serviceClient } from "./helpers";

const nick = (prefix: string) => `${prefix}${Date.now().toString().slice(-5)}`.replace(/\d/g, (d) => "abcdefghij"[Number(d)]);

async function expectNoSeriousViolations(page: Page, where: string) {
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const serious = result.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${where}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target}`)).toEqual([]);
}

test("a parent builds a talk board and goal steps; the child taps a message and sees the steps", async ({ page }) => {
  const nickname = nick("Ivy");
  await familyWithChild(page, nickname);
  const { data: child } = await serviceClient().from("child_profiles").select("id").eq("nickname", nickname).single();

  // Parent: a talk board from a starting point.
  await page.goto(`/parent/children/${child!.id}`);
  await page.getByRole("link", { name: "Talk boards" }).click();
  await expect(page.getByRole("heading", { name: `${nickname}'s talk boards` })).toBeVisible();
  await page.getByRole("button", { name: /My needs/ }).click();
  await expect(page.getByText("Added. Change any picture, then save.")).toBeVisible();
  await page.getByLabel("Words for cell 1").fill("I'm hungry now");
  await page.getByRole("button", { name: "Move picture 2 earlier" }).click();
  await expect(page.getByLabel("Words for cell 1")).toHaveValue("Drink, please");
  await expectNoSeriousViolations(page, "talk board builder");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved. It shows in child mode")).toBeVisible();
  await expectNoSeriousViolations(page, "talk boards");

  // Parent: a goal with two small steps, one reached with visual support.
  await page.goto(`/parent/children/${child!.id}/learning`);
  await page.getByLabel("New goal").fill("Ask for a break when I need one");
  await page.getByRole("button", { name: "Add goal" }).click();
  await page.getByLabel("Add a small step").fill("Point to my break card");
  await page.getByRole("button", { name: "Add step" }).click();
  await expect(page.getByText("Steps updated.")).toBeVisible();
  await page.getByLabel("Add a small step").fill("Use my break card once this week");
  await page.getByRole("button", { name: "Add step" }).click();
  await expect(page.getByRole("button", { name: "Mark Use my break card once this week reached" })).toBeVisible();
  const reachForm = page.locator("form").filter({ has: page.getByRole("button", { name: "Mark Point to my break card reached" }) });
  await reachForm.getByLabel("With pictures or visual support").check();
  await expect(reachForm.getByLabel("With pictures or visual support")).toBeChecked();
  await reachForm.getByRole("button", { name: "Mark Point to my break card reached" }).click();
  await expect(page.getByText("Reached: with pictures or visual support")).toBeVisible();
  await expect(page.getByText("(1 of 2 reached)")).toBeVisible();

  // Printables.
  await page.goto(`/parent/children/${child!.id}/printables`);
  await expect(page.getByRole("heading", { name: `Printables for ${nickname}` })).toBeVisible();
  await page.getByRole("link", { name: "Print the goal steps chart" }).click();
  await expect(page.getByText("Use my break card once this week")).toBeVisible();
  await page.goto(`/parent/children/${child!.id}/printables/picture-cards`);
  await expect(page.getByText("I need a break")).toBeVisible();

  // Child: My Talk Board.
  await page.goto("/parent");
  await page.getByRole("button", { name: `Open the academy for ${nickname}` }).click();
  await expect(page).toHaveURL(/\/student$/);
  await page.getByRole("link", { name: "My Talk Board" }).first().click();
  await expect(page.getByRole("heading", { name: "My needs" })).toBeVisible();
  const strip = page.getByRole("region", { name: "My message" });
  await expect(strip.getByText("Tap pictures to make a message.")).toBeVisible();
  await page.getByRole("button", { name: /Drink, please/ }).click();
  await page.getByRole("button", { name: /I need a break/ }).click();
  await expect(strip.getByText("Drink, please")).toBeVisible();
  await expect(strip.getByText("I need a break")).toBeVisible();
  await strip.getByRole("button", { name: "Take one back" }).click();
  await expect(strip.getByText("I need a break")).toHaveCount(0);
  await expectNoSeriousViolations(page, "my talk board");
  await strip.getByRole("button", { name: "Clear" }).click();
  await expect(strip.getByText("Tap pictures to make a message.")).toBeVisible();

  // Child: goal steps on My Goals.
  await page.goto("/student/goals");
  const steps = page.getByRole("list", { name: "Small steps for Ask for a break when I need one" });
  await expect(steps.getByText("Point to my break card")).toBeVisible();
  await expect(page.getByText("1 of 2 small steps reached. Keep going at your own pace.")).toBeVisible();
  await expectNoSeriousViolations(page, "my goals with steps");
});

test("the Charm Crew page introduces the Every Ability Crew as draft art", async ({ page }) => {
  await page.goto("/charm-crew");
  await expect(page.getByRole("heading", { name: "Meet the Every Ability Crew" })).toBeVisible();
  for (const name of ["Leo", "Amara", "Kai", "Rosa", "Noah", "Zara"]) {
    await expect(page.getByRole("heading", { name: new RegExp(`^${name} · age`) })).toBeVisible();
  }
  await expect(page.getByText("Draft character art: painted versions come later")).toBeVisible();
  await expectNoSeriousViolations(page, "Charm Crew page");
});
