import { expect, test, type Page } from "@playwright/test";
import { familyWithChild } from "./helpers";

async function next(page: Page) {
  await page.getByRole("button", { name: "Next", exact: true }).click();
}

test("a parent completes My Growth Journey, resumes, reviews and approves the plan", async ({ page }) => {
  await familyWithChild(page, "Maya");
  await page.getByRole("link", { name: "Start My Growth Journey" }).click();

  // Welcome screen.
  await expect(page.getByRole("heading", { name: "Every Child Has Their Own Journey." })).toBeVisible();
  await expect(page.getByText("This is not a medical diagnosis or an evaluation.")).toBeVisible();
  await page.getByRole("button", { name: "Let's Get to Know Your Child" }).click();

  // About, interests, traits (skipped), strengths.
  await expect(page.getByRole("heading", { name: "About Maya" })).toBeVisible();
  await next(page);
  await expect(page.getByRole("heading", { name: "What does your child enjoy most?" })).toBeVisible();
  await page.getByText("Cooking", { exact: true }).filter({ visible: true }).click();
  await next(page);
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByRole("heading", { name: "What does your child already do well?" })).toBeVisible();
  await page.getByText("Shows kindness", { exact: true }).filter({ visible: true }).click();
  await next(page);

  // Goals, ranked.
  await page.getByRole("button", { name: "+ Learn proper dining etiquette" }).click();
  await page.getByRole("button", { name: "+ Encourage sharing" }).click();
  await page.getByRole("button", { name: "Move Encourage sharing up" }).click();
  await expect(page.getByText("2 of 5 chosen")).toBeVisible();
  await next(page);

  // Save and resume: leave and come back to the same screen.
  await expect(page.getByRole("heading", { name: /meaningful progress/ })).toBeVisible();
  await page.goto("/parent");
  await page.getByRole("link", { name: "Continue My Growth Journey" }).click();
  await expect(page.getByRole("heading", { name: /meaningful progress/ })).toBeVisible();
  await page.getByRole("button", { name: "Skip" }).click();

  // Everyday skills focused on the chosen goals: answer each, at most 15.
  const learning = page.getByText("Is currently learning this skill").filter({ visible: true });
  await expect(learning).toBeVisible();
  let skills = 0;
  while ((await learning.count()) > 0) {
    const heading = await page.locator("h1").filter({ visible: true }).innerText();
    await learning.click();
    await next(page);
    await expect(page.locator("h1").filter({ visible: true })).not.toHaveText(heading);
    skills++;
    expect(skills).toBeLessThanOrEqual(15);
  }
  expect(skills).toBeGreaterThan(1);

  // Comfort settings, communication and environment (skipped), schedule.
  await expect(page.getByRole("heading", { name: /comfortable and effective/ })).toBeVisible();
  await page.getByText("No timers", { exact: true }).filter({ visible: true }).click();
  await next(page);
  await page.getByRole("button", { name: "Skip" }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await page.getByText("Four days a week").filter({ visible: true }).click();
  await next(page);

  await page.getByRole("button", { name: "Build Maya's plan" }).click();
  await expect(page).toHaveURL(/\/plan$/);
  await expect(page.getByRole("heading", { name: "Your Child's Growth Journey Is Ready!" })).toBeVisible();
  await expect(page.getByText(/We recommend Charm School because you selected sharing and dining etiquette/)).toBeVisible();
  await expect(page.getByText("not a test result, an evaluation or a diagnosis")).toBeVisible();
  await expect(page.getByRole("heading", { name: "First 7 days" })).toBeVisible();
  // No timed game is planned when "No timers" is on.
  await expect(page.getByText("4 days a week, about 10 minutes")).toBeVisible();

  // Remove and put back an item, then approve.
  const remove = page.getByRole("button", { name: /^Remove / }).first();
  await remove.click();
  await expect(page.getByRole("button", { name: /^Put back / }).first()).toBeVisible();
  await page.getByRole("button", { name: "Approve plan" }).click();
  await expect(page.getByText("Plan approved.")).toBeVisible();

  // The comfort answer and goals were carried into Every Ability learning settings.
  await page.getByRole("link", { name: "Change learning settings and goals" }).click();
  await expect(page.getByRole("checkbox", { name: "No timers" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Tap instead of drag" })).not.toBeChecked();
  await expect(page.getByRole("heading", { name: "Maya's goals" })).toBeVisible();
  await expect(page.getByText("Super Sharer", { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByText("Table Star", { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await page.goto("/parent");

  // The parent's Growth Journey tab: weekly calendar, schedule and adding a course.
  await page.getByRole("link", { name: "Growth Journey", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Maya's Growth Journey" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "This week" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Thursday" })).toBeVisible();
  await page.getByLabel("How often").selectOption("2");
  await page.getByRole("button", { name: "Save schedule" }).click();
  await expect(page.getByText("Schedule saved.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tuesday" }).filter({ visible: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Monday" }).filter({ visible: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Add to plan" }).click();
  await expect(page.getByText("Course added to the plan.")).toBeVisible();
  await page.goto("/parent");

  // The child sees My Adventure and a welcome they can take.
  await page.getByRole("button", { name: "Open the academy for Maya" }).click();
  await expect(page).toHaveURL(/\/student$/);
  await expect(page.getByRole("heading", { name: "Continue Learning" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Your adventure is ready/ })).toBeVisible();
  // My Adventure lives on My Goals.
  await page.goto("/student/goals");
  await expect(page.getByRole("heading", { name: "My Adventure" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Today's adventure" })).toBeVisible();
  await expect(page.getByText("Super Sharer").first()).toBeVisible();
  // Nothing from the parent's answers or the plan's reasons reaches the child.
  await expect(page.getByText(/because you selected/)).toHaveCount(0);
  await page.goto("/student");
  await page.getByRole("link", { name: /Your adventure is ready/ }).click();
  await expect(page.getByRole("heading", { name: "Hello, Maya!" })).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByRole("heading", { name: "Meet the Charm Crew" })).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Cooking" }).click();
  await expect(page.getByRole("button", { name: "✓ Cooking" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByRole("heading", { name: "Start your adventure" })).toBeVisible();
  await page.getByRole("button", { name: "Explore the campus" }).click();
  await expect(page).toHaveURL(/\/student$/);
  await expect(page.getByRole("heading", { name: "Continue Learning" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Your adventure is ready/ })).toHaveCount(0);
});

test("the welcome screen can be done later and works with the keyboard", async ({ page }) => {
  await familyWithChild(page, "Leo");
  await page.getByRole("link", { name: "Start My Growth Journey" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Every Child Has Their Own Journey." })).toBeVisible();
  await page.getByRole("link", { name: "Complete This Later" }).click();
  await expect(page).toHaveURL(/\/parent/);
  await expect(page.getByRole("link", { name: "Start My Growth Journey" })).toBeVisible();
});
