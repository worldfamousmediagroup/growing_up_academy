import { expect, test } from "@playwright/test";
import { familyWithChild, finishCharmSchool, serviceClient } from "./helpers";

const nick = (prefix: string) => `${prefix}${Date.now().toString().slice(-5)}`.replace(/\d/g, (d) => "abcdefghij"[Number(d)]);

/**
 * Money Masters (sample): a premium child takes a lesson and its quiz, plays
 * the pretend-money simulator (earn, sort, spend, save, share), finds it saved
 * after a reload, and sees the Money Masters challenges.
 */
test("a premium child learns about money and plays the Coin Jar Challenge", async ({ page }) => {
  const nickname = nick("Penny");
  await familyWithChild(page, nickname);
  await finishCharmSchool(nickname);
  // Premium for this family only, as a test subscription row. No billing involved.
  const db = serviceClient();
  const { data: child } = await db.from("child_profiles").select("id, household_id").eq("nickname", nickname).single();
  const { data: plan } = await db.from("plans").select("id").eq("slug", "premium").single();
  const { error } = await db.from("subscriptions").insert({ household_id: child!.household_id, plan_id: plan!.id, status: "active" });
  expect(error).toBeNull();

  await page.goto("/parent");
  await page.getByRole("button", { name: `Open the academy for ${nickname}` }).click();
  await expect(page).toHaveURL(/\/student$/);
  await page.goto("/student/place/money-lab");
  await expect(page.getByRole("heading", { name: "Money Lab" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Money Basics" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Smart Money Habits" })).toBeVisible();

  // A lesson with its quiz.
  await page.getByRole("link", { name: /Needs and Wants/ }).click();
  await expect(page.getByRole("heading", { name: "Needs and Wants", level: 1 })).toBeVisible();
  await expect(page.getByText(/^SAMPLE LESSON\./)).toBeVisible();
  for (const [left, right] of [["Healthy food", "Need"], ["A new video game", "Want"], ["A warm coat in winter", "Need"], ["A giant lollipop", "Want"]]) {
    await page.getByLabel(new RegExp(`Answer for: .*${left}`)).selectOption(right);
  }
  await page.getByRole("button", { name: "Check my matches" }).click();
  await expect(page.getByText(/^Yes!/)).toBeVisible();
  await expect(page.getByText("1 of 1 games finished")).toBeVisible();
  await page.getByRole("button", { name: "I finished this lesson" }).click();
  await expect(page.getByText("You finished this lesson.")).toBeVisible();
  await page.getByRole("link", { name: "Choose another lesson" }).click();
  await expect(page).toHaveURL(/\/student\/place\/money-lab$/);

  // The simulator.
  await page.getByRole("link", { name: "Play the simulator" }).click();
  await expect(page.getByRole("heading", { name: "Coin Jar Challenge" })).toBeVisible();
  await expect(page.getByText("pretend coins", { exact: true })).toBeVisible();
  const jar = (name: string) => page.getByTestId(`jar-${name}`);

  await page.getByRole("button", { name: /Water the plants/ }).click();
  await expect(jar("unsorted")).toHaveText("3");
  await expect(page.getByRole("button", { name: /Water the plants/ })).toBeDisabled();
  await page.getByRole("button", { name: "Put all coins in the spend jar" }).click();
  await expect(jar("spend")).toHaveText("3");
  await page.getByRole("button", { name: /Buy Sticker pack/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "That's a want" })).toBeVisible();
  await expect(jar("spend")).toHaveText("1");

  await page.getByRole("button", { name: "🌅 Start a new day" }).click();
  await page.getByRole("button", { name: /Help wash vegetables/ }).click();
  await page.getByRole("button", { name: "Put all coins in the save jar" }).click();
  await page.getByRole("button", { name: /A kite/ }).click();
  await expect(page.getByRole("progressbar", { name: "Saving for A kite" })).toHaveAttribute("aria-valuenow", "27");
  await page.getByRole("button", { name: /Feed the pet/ }).click();
  await page.getByRole("button", { name: "Put 1 coin in the share jar" }).click();
  await page.getByRole("button", { name: "Put 1 coin in the share jar" }).click();
  await page.getByRole("button", { name: /Share with The food drive/ }).click();
  await expect(page.getByText("You have earned 9 coins and shared 2 coins so far.")).toBeVisible();

  // Saved for next time.
  await page.waitForTimeout(800);
  await page.reload();
  await expect(jar("save")).toHaveText("4");
  await expect(jar("spend")).toHaveText("1");
  await expect(page.getByText("Day 2", { exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "My shelf" }).getByText("Sticker pack")).toBeVisible();

  // Money Masters challenges sit with the Charm School ones.
  await page.goto("/student/achievements");
  await expect(page.getByRole("heading", { name: "The Money Masters Badge" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "The Manners Badge" })).toBeVisible();
  const section = page.locator("#badge-money-masters");
  await section.getByRole("button", { name: "Start this challenge" }).first().click();
  await expect(section.getByText("Working on it")).toBeVisible();
});

test("a free family's child sees the Money Lab closed and no money challenges", async ({ page }) => {
  const nickname = nick("Frankie");
  await familyWithChild(page, nickname);
  await finishCharmSchool(nickname);
  await page.getByRole("button", { name: `Open the academy for ${nickname}` }).click();
  await expect(page).toHaveURL(/\/student$/);
  await page.goto("/student/place/money-lab");
  await expect(page.getByText("This building opens with the Premium plan. Ask your grown-up about it.")).toBeVisible();
  await expect(page.getByText(/price|upgrade|\$/i)).toHaveCount(0);
  // The page streams, so the not-found shows as content rather than a 404 status.
  await page.goto("/student/money-lab");
  await expect(page.getByText("This page could not be found.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Coin Jar Challenge" })).toHaveCount(0);
  await page.goto("/student/achievements");
  await expect(page.getByRole("heading", { name: "The Manners Badge" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "The Money Masters Badge" })).toHaveCount(0);
});
