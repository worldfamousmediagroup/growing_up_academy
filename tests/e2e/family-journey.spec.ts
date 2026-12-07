import { expect, test } from "@playwright/test";
import { answerLessonQuiz } from "./helpers";

/**
 * The core family journey: a parent signs up, gives consent, adds a child,
 * hands over the tablet, the child finishes a lesson, cannot reach the parent
 * area, and only the parent's password leaves child mode.
 */
test("parent sign-up to child lesson and back", async ({ page }) => {
  const email = `parent.${Date.now()}@example.test`;
  const password = "correct-horse-battery";

  await page.goto("/get-started");
  await page.getByLabel("Your name").fill("Test Parent");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create parent account" }).click();

  await expect(page).toHaveURL(/\/parent\/consent/);
  await page.getByRole("checkbox", { name: /parent or legal guardian/ }).check();
  await page.getByRole("checkbox", { name: /I have read the notice/ }).check();
  await page.getByLabel("Type your full name to sign").fill("Test Parent");
  await page.getByRole("button", { name: "Give consent and continue" }).click();

  await expect(page).toHaveURL(/\/parent\/children\/new/);
  await page.getByLabel("First name or nickname").fill("x@bad");
  await page.getByLabel("Birth year").selectOption(String(new Date().getUTCFullYear() - 8));
  await page.getByRole("button", { name: "Add child" }).click();
  await expect(page.getByText("Start with a letter")).toBeVisible();

  // A nickname problem never shows up as a birth-year problem.
  await expect(page.getByText("Choose your child's birth year.")).toHaveCount(0);

  // Up to 6 interests: the rest are switched off until one is unpicked.
  for (const interest of ["Animals", "Art", "Building", "Cooking", "Dance", "Music"]) {
    await page.getByText(interest, { exact: true }).click();
  }
  await expect(page.getByRole("checkbox", { name: "Nature" })).toBeDisabled();
  await page.getByText("Music", { exact: true }).click();
  await expect(page.getByRole("checkbox", { name: "Nature" })).toBeEnabled();

  await page.getByLabel("First name or nickname").fill("Ava");
  await page.getByRole("button", { name: "Add child" }).click();
  // A new child goes straight to the My Growth Journey welcome, which can be done later.
  await expect(page).toHaveURL(/\/parent\/journey\//);
  await page.getByRole("link", { name: "Complete This Later" }).click();
  await expect(page).toHaveURL(/\/parent\?added=/);
  await expect(page.getByRole("heading", { name: "Ava" })).toBeVisible();

  await page.getByRole("button", { name: "Open the academy for Ava" }).click();
  await expect(page).toHaveURL(/\/student$/);
  await expect(page.getByRole("heading", { name: /Welcome, Ava!/ })).toBeVisible();
  // The parent is signed out on this device: only the child session cookie is left.
  const cookieNames = (await page.context().cookies()).map((c) => c.name);
  expect(cookieNames).toContain("gua_child");
  expect(cookieNames.filter((n) => n.startsWith("sb-"))).toEqual([]);
  // No prices or upgrade prompts anywhere in the child's area.
  await expect(page.getByText(/\$\d/)).toHaveCount(0);

  await page.getByRole("link", { name: /^(My Learning|Learn)$/ }).first().click();
  await page.getByRole("link", { name: /Charm School\s*Open/ }).click();
  await page.getByRole("link", { name: /Hello and Welcome/ }).click();
  await answerLessonQuiz(page);
  await page.getByRole("button", { name: "I finished this lesson" }).click();
  await expect(page.getByText("Well done, Ava!")).toBeVisible();

  // Child mode cannot open the parent area or billing.
  await page.goto("/parent");
  await expect(page).toHaveURL(/\/student\/grown-up/);
  await page.goto("/parent/billing");
  await expect(page).toHaveURL(/\/student\/grown-up/);

  await page.getByLabel("Parent password").fill("wrong-password-123");
  await page.getByRole("button", { name: "Open the parent area" }).click();
  await expect(page.getByText("That password is not right")).toBeVisible();

  await page.getByLabel("Parent password").fill(password);
  await page.getByRole("button", { name: "Open the parent area" }).click();
  await expect(page).toHaveURL(/\/parent$/);
  await expect(page.getByText("Lessons done")).toBeVisible();
  await expect(page.locator("dd").first()).toHaveText("1");

  // Leaving child mode ended that child session for good: reusing the old cookie opens nothing.
  await page.getByRole("button", { name: "Open the academy for Ava" }).click();
  await expect(page).toHaveURL(/\/student$/);
  const childCookie = (await page.context().cookies()).find((c) => c.name === "gua_child")!;
  await page.goto("/student/grown-up");
  await page.getByLabel("Parent password").fill(password);
  await page.getByRole("button", { name: "Open the parent area" }).click();
  await expect(page).toHaveURL(/\/parent$/);
  await page.context().clearCookies();
  await page.context().addCookies([childCookie]);
  await page.goto("/student");
  await expect(page).toHaveURL(/\/sign-in\?ended=1/);
  await expect(page.getByText("The academy session on this device has ended")).toBeVisible();
});

test("a second child is refused on the free plan", async ({ page }) => {
  const email = `parent2.${Date.now()}@example.test`;
  await page.goto("/get-started");
  await page.getByLabel("Your name").fill("Second Parent");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct-horse-battery");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create parent account" }).click();
  await expect(page).toHaveURL(/\/parent\/consent/);

  // Adding a child before consent sends the parent to the consent notice.
  await page.goto("/parent/children/new");
  await expect(page).toHaveURL(/\/parent\/consent/);

  await page.getByRole("checkbox", { name: /parent or legal guardian/ }).check();
  await page.getByRole("checkbox", { name: /I have read the notice/ }).check();
  await page.getByLabel("Type your full name to sign").fill("Second Parent");
  await page.getByRole("button", { name: "Give consent and continue" }).click();
  await expect(page).toHaveURL(/\/parent\/children\/new/);
  for (const name of ["Ben", "Cleo"]) {
    await page.goto("/parent/children/new");
    await page.getByLabel("First name or nickname").fill(name);
    await page.getByLabel("Birth year").selectOption(String(new Date().getUTCFullYear() - 10));
    await page.getByRole("button", { name: "Add child" }).click();
    await page.waitForLoadState("networkidle");
  }
  await expect(page.getByText("Your plan includes one child profile")).toBeVisible();
});

test("signed-out visitors are sent to sign in", async ({ page }) => {
  await page.goto("/parent");
  await expect(page).toHaveURL(/\/sign-in/);
  await page.goto("/student");
  await expect(page).toHaveURL(/\/sign-in/);
});
