import { expect, test } from "@playwright/test";
import { familyWithChild } from "./helpers";

test("a parent can set a new password in Settings and sign in with it", async ({ page }) => {
  const { email } = await familyWithChild(page, "Pia");
  const fresh = "a-brand-new-passphrase";
  await page.goto("/parent/settings");
  await page.getByLabel("Type it again").fill("does-not-match-at-all");
  await page.getByLabel("New password").fill(fresh);
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByText("The two passwords do not match.")).toBeVisible();
  await page.getByLabel("New password").fill(fresh);
  await page.getByLabel("Type it again").fill(fresh);
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByText("Password saved.")).toBeVisible();

  await page.context().clearCookies();
  await page.goto("/sign-in");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(fresh);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/parent/);
});
