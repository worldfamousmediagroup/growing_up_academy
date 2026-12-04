import { expect, test, type Page } from "@playwright/test";

async function attempt(page: Page, email: string, password: string) {
  await page.locator('input[name="email"]').first().fill(email);
  await page.locator('input[name="password"]').first().fill(password);
  // Wait for this attempt's own answer, not the message left from the last one.
  await Promise.all([
    page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/sign-in"),
    page.getByRole("button", { name: "Sign in" }).click(),
  ]);
}

/** Repeated sign-in attempts for one email are slowed down, whatever the password. */
test("sign-in is rate limited per email", async ({ page }) => {
  const email = `nobody.${Date.now()}@example.test`;
  await page.goto("/sign-in");
  await page.waitForLoadState("networkidle");
  for (let i = 0; i < 8; i++) {
    await attempt(page, email, `wrong-password-${i}`);
    await expect(page.getByText("That email and password do not match")).toBeVisible();
  }
  await attempt(page, email, "wrong-password-x");
  await expect(page.getByText("Too many tries")).toBeVisible();
});
