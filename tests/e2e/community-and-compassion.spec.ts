import { expect, test } from "@playwright/test";
import { familyWithChild, finishCharmSchool, serviceClient } from "./helpers";

const nick = (prefix: string) => `${prefix}${Date.now().toString().slice(-5)}`.replace(/\d/g, (d) => "abcdefghij"[Number(d)]);

/** Community and Compassion (sample): a premium child plays a nature game and finds the program's challenges. */
test("a premium child learns to care for others", async ({ page }) => {
  const nickname = nick("Kind");
  await familyWithChild(page, nickname);
  await finishCharmSchool(nickname);
  const db = serviceClient();
  const { data: child } = await db.from("child_profiles").select("household_id").eq("nickname", nickname).single();
  const { data: plan } = await db.from("plans").select("id").eq("slug", "premium").single();
  expect((await db.from("subscriptions").insert({ household_id: child!.household_id, plan_id: plan!.id, status: "active" })).error).toBeNull();

  await page.goto("/parent");
  await page.getByRole("button", { name: `Open the academy for ${nickname}` }).click();
  await expect(page).toHaveURL(/\/student$/);
  await page.goto("/student/place/kindness-garden");
  await expect(page.getByRole("heading", { name: "Kindness Garden" })).toBeVisible();
  for (const course of ["Caring for Others", "My Community", "Caring for Our World"]) await expect(page.getByRole("heading", { name: course })).toBeVisible();

  await page.getByRole("link", { name: /Kind to Animals and Nature/ }).click();
  await expect(page.getByText(/^SAMPLE LESSON\./)).toBeVisible();
  // The lesson is taught first; its five-question quiz comes after.
  await page.getByRole("button", { name: "I'm ready for the quiz!" }).click();
  await page.getByRole("button", { name: /Watering a plant/ }).click();
  await expect(page.getByText("Not quite. Have another try!")).toBeVisible();
  await page.getByRole("button", { name: /Picking all the flowers/ }).click();
  await expect(page.getByText(/1 star so far/)).toBeVisible();
  await page.getByRole("link", { name: "← Back" }).click();

  await expect(page.getByText("The Kind Heart Badge")).toBeVisible();
  await page.getByRole("link", { name: "See the challenges" }).click();
  await expect(page.getByRole("heading", { name: "The Kind Heart Badge" })).toBeVisible();
  await expect(page.locator("#badge-community-and-compassion").getByText("Gratitude jar.")).toBeVisible();
});

test("a free family's child sees the Kindness Garden closed", async ({ page }) => {
  const nickname = nick("Joy");
  await familyWithChild(page, nickname);
  await finishCharmSchool(nickname);
  await page.getByRole("button", { name: `Open the academy for ${nickname}` }).click();
  await expect(page).toHaveURL(/\/student$/);
  await page.goto("/student/place/kindness-garden");
  await expect(page.getByText("This building opens with the Premium plan. Ask your grown-up about it.")).toBeVisible();
  await page.goto("/student/achievements");
  await expect(page.getByRole("heading", { name: "The Kind Heart Badge" })).toHaveCount(0);
});
