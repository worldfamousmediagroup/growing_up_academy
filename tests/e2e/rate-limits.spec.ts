import { expect, test, type Page } from "@playwright/test";

async function attempt(page: Page, email: string, password: string) {
  // Fill and submit in one step, so a form reset from the previous answer cannot clear the fields in between.
  await Promise.all([
    page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/sign-in"),
    page.evaluate(
      ([e, p]) => {
        const form = document.querySelector<HTMLFormElement>('form:has(input[name="password"])')!;
        (form.elements.namedItem("email") as HTMLInputElement).value = e;
        (form.elements.namedItem("password") as HTMLInputElement).value = p;
        form.requestSubmit();
      },
      [email, password],
    ),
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
