import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { familyWithChild } from "./helpers";

/**
 * Academy World, Phase One. The 3D scene is tested through the fixture page
 * (WORLD_FIXTURES=on, set by playwright.config.ts) so it needs no database;
 * the real page is checked to stay hidden while the academy_world flag is off.
 * Headless Chromium draws WebGL in software, so the device check picks "low".
 */
test.describe("Academy World fixture", () => {
  // Software WebGL on CI runners draws a few frames a second, so walking takes longer than on a real device.
  test.describe.configure({ timeout: 120_000 });
  test("loads the courtyard, walks to the fountain without steering and reads its words", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/design-fixtures/world");
    const world = page.getByTestId("academy-world");
    await expect(world).toBeVisible({ timeout: 60_000 });
    await expect(world).toHaveAttribute("data-quality", "low");
    await expect(page.getByText("Draft 3D art")).toBeVisible();
    // Every world button is always there.
    for (const name of ["Home", "My Map", "Today's Adventure", "Exit World", "Settings", "Calm Corner", "My Avatar", "My Achievements"]) {
      await expect(page.getByRole(/Home|Exit|Calm|Achievements/.test(name) ? "link" : "button", { name: new RegExp(name) }).first()).toBeVisible();
    }
    await expect(page.getByRole("link", { name: /Calm Corner/ })).toHaveAttribute("href", "/student/calm?from=/student/world");

    // Movement is optional: one tap walks there.
    await page.getByRole("button", { name: "Go to The Kindness Fountain" }).click();
    const look = page.getByRole("button", { name: "Look", exact: true });
    await expect(look).toBeVisible({ timeout: 60_000 });
    await look.click();
    const dialog = page.getByRole("dialog", { name: "The Kindness Fountain" });
    await expect(dialog).toContainText("Welcome to the Kindness Fountain!");
    await dialog.getByRole("button", { name: "Next" }).click();
    await dialog.getByRole("button", { name: "Next" }).click();
    await expect(dialog).toContainText("Who would you like to wish something nice for today?");
    await dialog.getByRole("button", { name: "Done" }).click();
    await expect(dialog).toBeHidden();

    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("keyboard walks, the map opens, and comfort settings stick on this device", async ({ page }) => {
    await page.goto("/design-fixtures/world");
    await expect(page.getByTestId("academy-world")).toBeVisible({ timeout: 60_000 });
    await page.keyboard.down("KeyW");
    await page.waitForTimeout(1500);
    await page.keyboard.up("KeyW");

    await page.getByRole("button", { name: /My Map/ }).click();
    await expect(page.getByRole("dialog", { name: "My Map" })).toContainText("Welcome Plaza");
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: /Settings/ }).click();
    const settings = page.getByRole("dialog", { name: "World settings" });
    await settings.getByLabel("Keep the camera still").check();
    await settings.getByRole("button", { name: "far" }).click();
    await settings.getByRole("button", { name: "Done" }).click();
    await page.reload();
    await expect(page.getByTestId("academy-world")).toBeVisible({ timeout: 60_000 });
    await page.getByRole("button", { name: /Settings/ }).click();
    await expect(page.getByRole("dialog", { name: "World settings" }).getByLabel("Keep the camera still")).toBeChecked();
    await expect(page.getByRole("dialog", { name: "World settings" }).getByRole("button", { name: "far" })).toHaveAttribute("aria-pressed", "true");
  });

  test("a device without WebGL gets Classic Learning instead", async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      // @ts-expect-error test stub: pretend WebGL 2 is missing
      HTMLCanvasElement.prototype.getContext = function (type: string, ...rest: unknown[]) {
        return type === "webgl2" ? null : original.call(this, type as "2d", ...(rest as []));
      };
    });
    await page.goto("/design-fixtures/world");
    await expect(page.getByRole("heading", { name: "Academy World can't open on this device" })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("link", { name: "Go to Classic Learning" })).toBeVisible();
  });
});

test("the world stays hidden for children while the academy_world flag is off", async ({ page }) => {
  await familyWithChild(page, "Wren");
  await page.getByRole("button", { name: "Open the academy for Wren" }).click();
  await expect(page).toHaveURL(/\/student$/);
  await page.goto("/student/world");
  // The page streams, so the not-found shows as content rather than a 404 status.
  await expect(page.getByText("This page could not be found.")).toBeVisible();
  await expect(page.getByTestId("academy-world")).toHaveCount(0);
});
