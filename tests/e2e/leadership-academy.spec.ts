import { expect, test } from "@playwright/test";
import { familyWithChild, finishCharmSchool, serviceClient } from "./helpers";

const nick = (prefix: string) => `${prefix}${Date.now().toString().slice(-5)}`.replace(/\d/g, (d) => "abcdefghij"[Number(d)]);

/** Leadership Academy (sample): a premium child plays a leadership game and finds the program's challenges. */
test("a premium child learns to lead", async ({ page }) => {
  const nickname = nick("Leo");
  await familyWithChild(page, nickname);
  await finishCharmSchool(nickname);
  const db = serviceClient();
  const { data: child } = await db.from("child_profiles").select("household_id").eq("nickname", nickname).single();
  const { data: plan } = await db.from("plans").select("id").eq("slug", "premium").single();
  expect((await db.from("subscriptions").insert({ household_id: child!.household_id, plan_id: plan!.id, status: "active" })).error).toBeNull();

  await page.goto("/parent");
  await page.getByRole("button", { name: `Open the academy for ${nickname}` }).click();
  await expect(page).toHaveURL(/\/student$/);
  await page.goto("/student/place/leadership-hall");
  await expect(page.getByRole("heading", { name: "Leadership Hall" })).toBeVisible();
  for (const course of ["Lead Yourself", "Lead by Example", "Lead Together"]) await expect(page.getByRole("heading", { name: course })).toBeVisible();

  await page.getByRole("link", { name: /Making Fair Choices/ }).click();
  await expect(page.getByText(/^SAMPLE LESSON\./)).toBeVisible();
  // The lesson is taught first; its five-question quiz comes after.
  await page.getByRole("button", { name: "I'm ready for the quiz!" }).click();
  await page.getByRole("button", { name: /Taking turns choosing the game/ }).click();
  await expect(page.getByText("Not quite. Have another try!")).toBeVisible();
  await page.getByRole("button", { name: /Only letting your best friends play/ }).click();
  await expect(page.getByText(/1 star so far/)).toBeVisible();
  await page.getByRole("link", { name: "← Back" }).click();

  await expect(page.getByText("The Leadership Academy Badge")).toBeVisible();
  await page.getByRole("link", { name: "See the challenges" }).click();
  await expect(page.getByRole("heading", { name: "The Leadership Academy Badge" })).toBeVisible();
  await expect(page.locator("#badge-leadership-academy").getByText("Ask the quiet person.")).toBeVisible();
});

test("a free family's child sees the Leadership Hall closed", async ({ page }) => {
  const nickname = nick("Lark");
  await familyWithChild(page, nickname);
  await finishCharmSchool(nickname);
  await page.getByRole("button", { name: `Open the academy for ${nickname}` }).click();
  await expect(page).toHaveURL(/\/student$/);
  await page.goto("/student/place/leadership-hall");
  await expect(page.getByText("This building opens with the Premium plan. Ask your grown-up about it.")).toBeVisible();
  await page.goto("/student/achievements");
  await expect(page.getByRole("heading", { name: "The Leadership Academy Badge" })).toHaveCount(0);
});
