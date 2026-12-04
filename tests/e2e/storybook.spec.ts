import { expect, test, type Page } from "@playwright/test";

async function familyWithChild(page: Page, nickname: string) {
  const email = `reader.${Date.now()}@example.test`;
  const password = "correct-horse-battery";
  await page.goto("/get-started");
  await page.getByLabel("Your name").fill("Reading Parent");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create parent account" }).click();
  await expect(page).toHaveURL(/\/parent\/consent/);
  await page.getByRole("checkbox", { name: /parent or legal guardian/ }).check();
  await page.getByRole("checkbox", { name: /I have read the notice/ }).check();
  await page.getByLabel("Type your full name to sign").fill("Reading Parent");
  await page.getByRole("button", { name: "Give consent and continue" }).click();
  await expect(page).toHaveURL(/\/parent\/children\/new/);
  await page.getByLabel("First name or nickname").fill(nickname);
  await page.getByLabel("Birth year").selectOption(String(new Date().getUTCFullYear() - 8));
  await page.getByRole("button", { name: "Add child" }).click();
  await expect(page).toHaveURL(/\/parent\?added=/);
  return { email, password };
}

/**
 * Phase Two: a child reads The First Class (sample), makes a decision with a
 * kind retry, is returned to their page later, plays the quiz games, and the
 * parent sees the progress.
 */
test("a child reads Book One, decides, resumes and plays the quiz", async ({ page }) => {
  const { password } = await familyWithChild(page, "Remy");
  await page.getByRole("button", { name: "Open the academy for Remy" }).click();
  await expect(page).toHaveURL(/\/student$/);

  await page.getByRole("link", { name: /Storybook Library/ }).click();
  await page.getByRole("link", { name: "Read this book" }).first().click();
  await expect(page).toHaveURL(/\/student\/book\/the-first-class$/);
  await expect(page.getByText("Page 1 of 33")).toBeVisible();
  await expect(page.getByText("Sample story", { exact: true }).filter({ visible: true })).toHaveCount(1);

  // Pages 1 to 4, then the first decision on page 5.
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "Next →" }).click();
  await expect(page.getByText("Page 5 of 33")).toBeVisible();
  await expect(page.getByRole("button", { name: "Next →" })).toBeDisabled();
  await page.getByRole("button", { name: /B\. Laugh/ }).click();
  await expect(page.getByText("Try another choice!")).toBeVisible();
  await page.getByRole("button", { name: /C\. Say "Excuse me, I'm sorry,"/ }).click();
  await expect(page.getByText(/shows we care about how they feel/)).toBeVisible();
  await page.getByRole("button", { name: "Next →" }).click();
  await expect(page.getByText("Page 6 of 33")).toBeVisible();

  // The place is saved: coming back opens page 6.
  await page.waitForTimeout(500);
  await page.goto("/student/book/the-first-class");
  await expect(page.getByText("Page 6 of 33")).toBeVisible();

  // The transcript lists the whole book and can jump to any page.
  await page.getByRole("button", { name: "Transcript" }).click();
  await page.getByRole("button", { name: "Page 33" }).click();
  await expect(page.getByText("Page 33 of 33")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your real-world challenge" })).toBeVisible();

  await page.getByRole("link", { name: "Quiz →" }).click();
  await expect(page).toHaveURL(/\/quiz$/);
  await expect(page.getByText("0 of 5 games finished")).toBeVisible();
  await page.getByRole("button", { name: /Looking away/ }).click();
  await expect(page.getByText("Not quite. Have another try!")).toBeVisible();
  await page.getByRole("button", { name: /smiling and saying/ }).click();
  await expect(page.getByText("1 of 5 games finished")).toBeVisible();
  // No prices anywhere in the child's area.
  await expect(page.getByText(/\$\d/)).toHaveCount(0);

  // Back in the parent area, the progress shows on the child's profile.
  await page.waitForTimeout(500);
  await page.goto("/student/grown-up");
  await page.getByLabel("Parent password").fill(password);
  await page.getByRole("button", { name: "Open the parent area" }).click();
  await expect(page).toHaveURL(/\/parent$/);
  await page.getByRole("link", { name: "Edit", exact: true }).click();
  await expect(page.getByText(/The First Class/)).toBeVisible();
  await expect(page.getByText("Quiz games finished: 1.")).toBeVisible();
});

test("the free companion page plays the same quizzes without an account", async ({ page }) => {
  await page.goto("/q/b1");
  await expect(page).toHaveURL(/\/books\/the-first-class\/companion/);
  await expect(page.getByRole("heading", { name: /Spot the mistake/ })).toBeVisible();
  await page.getByRole("button", { name: /Talking while someone else is talking/ }).click();
  await expect(page.getByText("Good listeners wait their turn to talk.")).toBeVisible();
});
