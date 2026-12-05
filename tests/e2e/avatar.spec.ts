import { expect, test } from "@playwright/test";
import { familyWithChild, serviceClient } from "./helpers";

const nick = (prefix: string) => `${prefix}${Date.now().toString().slice(-5)}`.replace(/\d/g, (d) => "abcdefghij"[Number(d)]);

/**
 * The avatar builder shows the chosen look's styles first, every style is open
 * to every child (Jay's decision, 2026-12-04), and the choice is saved.
 */
test("a parent picks styles for a child's avatar, with every style open", async ({ page }) => {
  const first = nick("Kai");
  await familyWithChild(page, first);
  const db = serviceClient();
  const { data: child } = await db.from("child_profiles").select("id").eq("nickname", first).single();
  await page.goto(`/parent/children/${child!.id}`);

  const look = page.getByRole("group", { name: "Boy or girl" });
  const hair = page.getByRole("group", { name: "Hair", exact: true });
  await look.getByText("Girl", { exact: true }).click();
  await expect(hair.locator("label").first()).toHaveText("Long");
  await expect(hair.getByText("Fade", { exact: true })).toBeVisible();

  await look.getByText("Boy", { exact: true }).click();
  await expect(hair.locator("label").first()).toHaveText("Short");
  for (const style of ["Fade", "Waves", "Locs", "Cornrows", "Buzz cut", "Ponytail"]) await expect(hair.getByText(style, { exact: true })).toBeVisible();
  await expect(page.getByRole("group", { name: "Accessory" }).getByText("Bow")).toBeVisible();
  await hair.getByText("Waves", { exact: true }).click();

  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText(/saved/i).first()).toBeVisible();

  const { data } = await db.from("child_profiles").select("avatar").eq("id", child!.id).single();
  expect(data!.avatar).toMatchObject({ look: "boy", hair: "waves" });
});
