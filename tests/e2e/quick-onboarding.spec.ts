import { expect, test, type Page } from "@playwright/test";
import { familyWithChild } from "./helpers";

async function next(page: Page) {
  await page.getByRole("button", { name: "Next", exact: true }).click();
}

/**
 * Redesign phase 4: the 5-step setup (meet your child, goals, personalize,
 * schedule, review plan) builds the same kind of plan as the detailed
 * assessment, using the same question bank and engine.
 */
test("a parent builds a plan with the 5-step setup", async ({ page }) => {
  await familyWithChild(page, "Nia");
  await page.getByRole("link", { name: "Start My Growth Journey" }).click();
  await page.getByRole("button", { name: "Start the 5-step setup" }).click();

  // Step 1: meet your child.
  await expect(page.getByRole("heading", { name: "Meet Nia" })).toBeVisible();
  await expect(page.getByText("Step 1 of 5: Meet your child")).toBeAttached();
  await next(page);

  // Step 2: goals.
  await page.getByRole("button", { name: "+ Encourage sharing" }).click();
  await page.getByRole("button", { name: "+ Learn proper dining etiquette" }).click();
  await next(page);

  // Step 3: personalize (comfort settings, no diagnosis).
  await expect(page.getByText("Step 3 of 5: Personalize")).toBeAttached();
  await page.getByText("Read-aloud narration", { exact: true }).filter({ visible: true }).click();
  await next(page);

  // Save and resume on the same quick step.
  await page.goto("/parent");
  await page.getByRole("link", { name: "Continue My Growth Journey" }).click();
  await expect(page.getByText("Step 4 of 5: Schedule")).toBeAttached();

  // Step 4: schedule.
  await page.getByText("Four days a week").filter({ visible: true }).click();
  await next(page);

  // Step 5: review the plan.
  await expect(page.getByText("Step 5 of 5: Review plan")).toBeAttached();
  await expect(page.getByRole("button", { name: "Answer more questions" })).toHaveCount(0);
  await page.getByRole("button", { name: "Build Nia's plan" }).click();
  await expect(page).toHaveURL(/\/plan$/);
  await expect(page.getByRole("heading", { name: "Your Child's Growth Journey Is Ready!" })).toBeVisible();
  await expect(page.getByText(/sharing/).first()).toBeVisible();
});
